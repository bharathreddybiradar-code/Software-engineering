const express = require("express");
const Assessment = require("../models/assessment");
const Topic = require("../models/topic");
const auth = require("../middleware/auth");

const router = express.Router();

function getClassification(rating) {
  if (rating <= 2) return "Weak";
  if (rating === 3) return "Needs Revision";
  return "Strong";
}

function getSuggestedPriority(rating) {
  if (rating <= 2) return "High";
  if (rating === 3) return "Medium";
  return "Low";
}

router.post("/", auth, async (req, res) => {
  try {
    const { topicId, rating } = req.body;
    const numRating = Number(rating);
    if (!topicId || numRating < 1 || numRating > 5) {
      return res.status(400).json({ error: "Valid topicId and rating (1-5) are required" });
    }
    const topic = await Topic.findOne({ _id: topicId, userId: req.userId });
    if (!topic) return res.status(404).json({ error: "Topic not found" });

    const classification = getClassification(numRating);
    const assessedAt = new Date();

    const assessment = await Assessment.create({
      userId: req.userId,
      subjectId: topic.subjectId,
      topicId: topic._id,
      rating: numRating,
      classification,
      assessedAt,
    });

    // Update topic's latest rating without changing its completion status
    topic.latestRating = numRating;
    topic.latestClassification = classification;
    topic.lastAssessedAt = assessedAt;
    await topic.save();

    res.status(201).json({
      assessment,
      suggestedPriority: getSuggestedPriority(numRating),
      topic,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/", auth, async (req, res) => {
  try {
    const assessments = await Assessment.find({ userId: req.userId })
      .populate("subjectId", "subjectName")
      .populate("topicId", "topicName status")
      .sort({ assessedAt: -1 });
    res.json(assessments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/weak", auth, async (req, res) => {
  try {
    const weakTopics = await Topic.find({
      userId: req.userId,
      latestClassification: "Weak",
    })
      .populate("subjectId", "subjectName")
      .sort({ latestRating: 1 });
    res.json(weakTopics);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/:id", auth, async (req, res) => {
  try {
    const numRating = Number(req.body.rating);
    if (numRating < 1 || numRating > 5) return res.status(400).json({ error: "Rating must be 1 to 5" });

    const classification = getClassification(numRating);
    const assessment = await Assessment.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { rating: numRating, classification, assessedAt: new Date() },
      { new: true }
    );
    if (!assessment) return res.status(404).json({ error: "Assessment not found" });

    await Topic.findOneAndUpdate(
      { _id: assessment.topicId, userId: req.userId },
      { latestRating: numRating, latestClassification: classification, lastAssessedAt: assessment.assessedAt }
    );
    res.json(assessment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/history/:topicId", auth, async (req, res) => {
  try {
    const history = await Assessment.find({ userId: req.userId, topicId: req.params.topicId }).sort({
      assessedAt: 1,
    });
    res.json(history);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;