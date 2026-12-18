const express = require("express");
const StudySession = require("../models/studySession");
const Subject = require("../models/subject");
const Topic = require("../models/topic");
const Notification = require("../models/notification");
const auth = require("../middleware/auth");

const router = express.Router();

async function validateSession(userId, body, excludeId = null) {
  const { subjectId, topicId, studyDate, startTime, endTime, priority } = body;
  if (!subjectId || !topicId) return "Valid subject and topic are required";
  if (!studyDate || isNaN(new Date(studyDate).getTime())) return "Valid study date is required";
  if (!startTime || !endTime || startTime >= endTime) return "Start time must be earlier than end time";
  if (!["High", "Medium", "Low"].includes(priority)) return "Priority must be High, Medium, or Low";

  const [subject, topic] = await Promise.all([
    Subject.findOne({ _id: subjectId, userId }),
    Topic.findOne({ _id: topicId, subjectId, userId }),
  ]);
  if (!subject || !topic) return "Selected subject or topic does not exist";

  // Check overlapping sessions on the same date
  const dayStart = new Date(studyDate);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  const sameDay = await StudySession.find({
    userId,
    studyDate: { $gte: dayStart, $lt: dayEnd },
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  });

  const overlaps = sameDay.some((s) => startTime < s.endTime && endTime > s.startTime);
  if (overlaps) return "This time slot overlaps with an existing study session";

  return null;
}

router.post("/", auth, async (req, res) => {
  try {
    const errMsg = await validateSession(req.userId, req.body);
    if (errMsg) return res.status(400).json({ error: errMsg });

    const session = await StudySession.create({
      userId: req.userId,
      subjectId: req.body.subjectId,
      topicId: req.body.topicId,
      studyDate: new Date(req.body.studyDate),
      startTime: req.body.startTime,
      endTime: req.body.endTime,
      priority: req.body.priority,
      notes: req.body.notes || "",
    });

    const populated = await StudySession.findById(session._id)
      .populate("subjectId", "subjectName")
      .populate("topicId", "topicName latestClassification");

    if (req.body.priority === "High") {
      await Notification.create({
        userId: req.userId,
        type: "Reminder",
        message: `High-priority session scheduled: ${populated.topicId.topicName} (${populated.subjectId.subjectName}) on ${new Date(session.studyDate).toLocaleDateString()} at ${session.startTime}.`,
      });
    }

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/", auth, async (req, res) => {
  try {
    const sessions = await StudySession.find({ userId: req.userId })
      .populate("subjectId", "subjectName")
      .populate("topicId", "topicName latestClassification")
      .sort({ studyDate: 1, startTime: 1 });
    res.json(sessions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/today", auth, async (req, res) => {
  try {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const sessions = await StudySession.find({
      userId: req.userId,
      studyDate: { $gte: start, $lt: end },
    })
      .populate("subjectId", "subjectName")
      .populate("topicId", "topicName")
      .sort({ startTime: 1 });
    res.json(sessions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/upcoming", auth, async (req, res) => {
  try {
    const tomorrow = new Date();
    tomorrow.setHours(0, 0, 0, 0);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const sessions = await StudySession.find({
      userId: req.userId,
      studyDate: { $gte: tomorrow },
      status: "Pending",
    })
      .populate("subjectId", "subjectName")
      .populate("topicId", "topicName")
      .sort({ studyDate: 1, startTime: 1 });
    res.json(sessions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/:id", auth, async (req, res) => {
  try {
    const errMsg = await validateSession(req.userId, req.body, req.params.id);
    if (errMsg) return res.status(400).json({ error: errMsg });

    const session = await StudySession.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      {
        subjectId: req.body.subjectId,
        topicId: req.body.topicId,
        studyDate: new Date(req.body.studyDate),
        startTime: req.body.startTime,
        endTime: req.body.endTime,
        priority: req.body.priority,
        notes: req.body.notes || "",
      },
      { new: true }
    )
      .populate("subjectId", "subjectName")
      .populate("topicId", "topicName latestClassification");

    if (!session) return res.status(404).json({ error: "Session not found" });
    res.json(session);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/:id/status", auth, async (req, res) => {
  try {
    const { status } = req.body;
    if (!["Pending", "Completed"].includes(status)) return res.status(400).json({ error: "Invalid status" });
    const session = await StudySession.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { status },
      { new: true }
    )
      .populate("subjectId", "subjectName")
      .populate("topicId", "topicName latestClassification");
    if (!session) return res.status(404).json({ error: "Session not found" });
    res.json(session);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/:id", auth, async (req, res) => {
  try {
    const deleted = await StudySession.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) return res.status(404).json({ error: "Session not found" });
    res.json({ message: "Session deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;