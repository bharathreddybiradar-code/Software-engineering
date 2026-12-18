const express = require("express");
const Topic = require("../models/topic");
const Subject = require("../models/subject");
const Assessment = require("../models/assessment");
const StudySession = require("../models/studySession");
const auth = require("../middleware/auth");

const router = express.Router();

router.post("/", auth, async (req, res) => {
  try {
    const { subjectId, topicName, description, estimatedDuration } = req.body;
    if (!subjectId || !topicName?.trim()) {
      return res.status(400).json({ error: "Subject and topic name are required" });
    }
    const subject = await Subject.findOne({ _id: subjectId, userId: req.userId });
    if (!subject) return res.status(404).json({ error: "Invalid subject" });

    const topic = await Topic.create({
      userId: req.userId,
      subjectId,
      topicName: topicName.trim(),
      description,
      estimatedDuration: Number(estimatedDuration) || 60,
    });
    res.status(201).json(await topic.populate("subjectId", "subjectName"));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/", auth, async (req, res) => {
  try {
    const filter = { userId: req.userId };
    if (req.query.subjectId) filter.subjectId = req.query.subjectId;
    if (req.query.status) filter.status = req.query.status;

    const topics = await Topic.find(filter)
      .populate("subjectId", "subjectName")
      .sort({ createdAt: -1 });
    res.json(topics);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/:id", auth, async (req, res) => {
  try {
    const topic = await Topic.findOne({ _id: req.params.id, userId: req.userId }).populate("subjectId", "subjectName");
    if (!topic) return res.status(404).json({ error: "Topic not found" });
    res.json(topic);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/:id", auth, async (req, res) => {
  try {
    const { topicName, subjectId, description, estimatedDuration } = req.body;
    const topic = await Topic.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { topicName, subjectId, description, estimatedDuration },
      { new: true }
    ).populate("subjectId", "subjectName");
    if (!topic) return res.status(404).json({ error: "Topic not found" });
    res.json(topic);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/:id/status", auth, async (req, res) => {
  try {
    const { status } = req.body;
    if (!["Not Started", "In Progress", "Completed"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }
    const topic = await Topic.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { status },
      { new: true }
    ).populate("subjectId", "subjectName");
    if (!topic) return res.status(404).json({ error: "Topic not found" });
    res.json(topic);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/:id", auth, async (req, res) => {
  try {
    const deleted = await Topic.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) return res.status(404).json({ error: "Topic not found" });
    await Promise.all([
      Assessment.deleteMany({ topicId: req.params.id, userId: req.userId }),
      StudySession.deleteMany({ topicId: req.params.id, userId: req.userId }),
    ]);
    res.json({ message: "Topic deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;