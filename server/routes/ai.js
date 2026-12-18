const express = require("express");
const multer = require("multer");
const { GoogleGenAI } = require("@google/genai");
const Subject = require("../models/subject");
const Topic = require("../models/topic");
const Assessment = require("../models/assessment");
const auth = require("../middleware/auth");

const router = express.Router();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = "gemini-3.5-flash-lite";

async function generateWithRetry(params, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      return await ai.models.generateContent(params);
    } catch (err) {
      const isOverloaded = err.status === 503 || err.message?.includes("503");
      if (!isOverloaded || i === retries - 1) throw err;
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") cb(null, true);
    else cb(new Error("Only PDF files are allowed"));
  },
});

// 1. Answer simple study questions in clean plain-text paragraphs
router.post("/ask", auth, async (req, res) => {
  try {
    const { question, subject } = req.body;
    const response = await generateWithRetry({
      model: MODEL,
      contents: `You are a friendly, clear study tutor${subject ? ` for ${subject}` : ""}.
Explain the answer in 3 to 4 short, easy-to-read paragraphs separated by a blank line.
Rules:
- Use simple language and include one short worked example if helpful.
- Do NOT use Markdown symbols (no **, *, #, or backticks).
- Do NOT use LaTeX math (no $, \\times, \\equiv, or \\pmod). Write math in plain text like "x = 8 (mod 15)".

Question: ${question}`,
    });
    res.json({ answer: response.text });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Analyze learning gaps from the new Topic & Assessment collections
router.post("/analyze-gaps", auth, async (req, res) => {
  try {
    const topics = await Topic.find({ userId: req.userId }).populate("subjectId", "subjectName");
    if (!topics.length) {
      return res.status(400).json({ error: "Add topics and rate them on the Self-Assessment page first." });
    }

    const summary = topics.map((t) => ({
      subject: t.subjectId?.subjectName || "Unknown",
      topic: t.topicName,
      status: t.status,
      rating: t.latestRating,
      classification: t.latestClassification,
    }));

    const response = await generateWithRetry({
      model: MODEL,
      contents: `Analyze this student's topic list and 1-5 self-assessment ratings (1-2 = Weak, 3 = Needs Revision, 4-5 = Strong).
Write 3 short, clear paragraphs separated by a blank line covering:
1. Weakest topics and subjects needing immediate attention.
2. Topics that are completed or in progress but still rated Weak or Needs Revision.
3. A practical 3-step study order for this week.
Do NOT use Markdown symbols like **, *, or #—write clean plain paragraphs.

Data: ${JSON.stringify(summary)}`,
    });

    res.json({ analysis: response.text });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Analyze uploaded PDF and sort topics Easy -> Medium -> Tough
router.post("/analyze-pdf", auth, (req, res) => {
  upload.single("pdf")(req, res, async (uploadErr) => {
    if (uploadErr) return res.status(400).json({ error: uploadErr.message });
    try {
      if (!req.file) return res.status(400).json({ error: "Please upload a PDF file." });

      const pdfBase64 = req.file.buffer.toString("base64");
      const response = await generateWithRetry({
        model: MODEL,
        contents: [
          { inlineData: { mimeType: "application/pdf", data: pdfBase64 } },
          `Analyze this study PDF/syllabus. Extract the main topics and sort them strictly from easiest to toughest (Easy first, then Medium, then Tough).
Return ONLY valid JSON matching this exact structure:
{
  "subject": "Detected subject name",
  "summary": "2-sentence overview of the PDF",
  "topics": [
    {
      "topic": "Topic name",
      "difficulty": "Easy",
      "reason": "Short 1-sentence reason for this difficulty",
      "estimatedMinutes": 45
    }
  ]
}`,
        ],
        config: { responseMimeType: "application/json" },
      });

      const cleanText = response.text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleanText);

      const order = { Easy: 1, Medium: 2, Tough: 3 };
      if (Array.isArray(parsed.topics)) {
        parsed.topics.sort((a, b) => (order[a.difficulty] || 2) - (order[b.difficulty] || 2));
      }

      res.json(parsed);
    } catch (err) {
      console.error("PDF analyze error:", err);
      res.status(500).json({ error: err.message });
    }
  });
});

// 4. Save extracted PDF topics directly into Subjects, Topics & Assessments
router.post("/import-pdf-topics", auth, async (req, res) => {
  try {
    const { subjectName, summary, topics } = req.body;
    if (!subjectName || !Array.isArray(topics) || !topics.length) {
      return res.status(400).json({ error: "Subject and topics are required" });
    }

    let subject = await Subject.findOne({
      userId: req.userId,
      subjectName: new RegExp(`^${subjectName.trim()}$`, "i"),
    });
    if (!subject) {
      subject = await Subject.create({
        userId: req.userId,
        subjectName: subjectName.trim(),
        description: summary || "Imported from PDF",
      });
    }

    const diffMap = {
      Easy: { rating: 4, classification: "Strong" },
      Medium: { rating: 3, classification: "Needs Revision" },
      Tough: { rating: 2, classification: "Weak" },
    };

    const createdTopics = [];
    for (const item of topics) {
      const mapped = diffMap[item.difficulty] || diffMap.Medium;
      const now = new Date();

      const topic = await Topic.create({
        userId: req.userId,
        subjectId: subject._id,
        topicName: item.topic,
        description: item.reason || "",
        estimatedDuration: Number(item.estimatedMinutes) || 45,
        status: "Not Started",
        latestRating: mapped.rating,
        latestClassification: mapped.classification,
        lastAssessedAt: now,
      });

      await Assessment.create({
        userId: req.userId,
        subjectId: subject._id,
        topicId: topic._id,
        rating: mapped.rating,
        classification: mapped.classification,
        assessedAt: now,
      });

      createdTopics.push(topic);
    }

    res.status(201).json({ subject, count: createdTopics.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// 5. Generate a 5-question MCQ quiz for any weak topic
router.post("/quiz", auth, async (req, res) => {
  try {
    const { subject, topic } = req.body;
    if (!topic) return res.status(400).json({ error: "Topic is required" });

    const response = await generateWithRetry({
      model: MODEL,
      contents: `Generate 5 clear multiple-choice questions to test a student's understanding of "${topic}"${subject ? ` in ${subject}` : ""}.
Rules:
- Use plain text only (no Markdown ** or LaTeX $).
- Provide exactly 4 short answer options per question.
- Return ONLY valid JSON matching this exact structure:
{
  "questions": [
    {
      "question": "Question text?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answerIndex": 0,
      "explanation": "Short 1-sentence explanation."
    }
  ]
}`,
      config: { responseMimeType: "application/json" },
    });

    const cleanText = response.text.replace(/```json|```/g, "").trim();
    res.json(JSON.parse(cleanText));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
module.exports = router;