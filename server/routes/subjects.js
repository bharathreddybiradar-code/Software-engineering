const express = require("express");
const Subject = require("../models/subject");
const Topic = require("../models/topic");
const Assessment = require("../models/assessment");
const StudySession = require("../models/studySession");
const auth = require("../middleware/auth");

const router = express.Router();

router.post("/", auth, async (req, res) => {
  try {
    const { subjectName, description } = req.body;
    if (!subjectName?.trim()) return res.status(400).json({ error: "Subject name is required" });
    const subject = await Subject.create({ userId: req.userId, subjectName: subjectName.trim(), description });
    res.status(201).json(subject);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/", auth, async (req, res) => {
  try {
    const [subjects, topics] = await Promise.all([
      Subject.find({ userId: req.userId }).sort({ createdAt: -1 }),
      Topic.find({ userId: req.userId }),
    ]);

    const enriched = subjects.map((s) => {
      const sTopics = topics.filter((t) => t.subjectId.toString() === s._id.toString());
      const completed = sTopics.filter((t) => t.status === "Completed").length;
      return {
        ...s.toObject(),
        totalTopics: sTopics.length,
        completedTopics: completed,
        progress: sTopics.length ? Math.round((completed / sTopics.length) * 100) : 0,
      };
    });
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/:id", auth, async (req, res) => {
  try {
    const subject = await Subject.findOne({ _id: req.params.id, userId: req.userId });
    if (!subject) return res.status(404).json({ error: "Subject not found" });
    res.json(subject);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/:id", auth, async (req, res) => {
  try {
    const { subjectName, description } = req.body;
    const subject = await Subject.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { subjectName, description },
      { new: true }
    );
    if (!subject) return res.status(404).json({ error: "Subject not found" });
    res.json(subject);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/:id", auth, async (req, res) => {
  try {
    const deleted = await Subject.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) return res.status(404).json({ error: "Subject not found" });
    await Promise.all([
      Topic.deleteMany({ subjectId: req.params.id, userId: req.userId }),
      Assessment.deleteMany({ subjectId: req.params.id, userId: req.userId }),
      StudySession.deleteMany({ subjectId: req.params.id, userId: req.userId }),
    ]);
    res.json({ message: "Subject deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;