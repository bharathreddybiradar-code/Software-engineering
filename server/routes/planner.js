const express = require("express");
const Assessment = require("../models/assessment");
const StudyPlan = require("../models/studyplan");
const auth = require("../middleware/auth");

const router = express.Router();

// Generate a prioritized study plan from an assessment
router.post("/generate", auth, async (req, res) => {
  try {
    const { assessmentId, dailyHours = 2, days = 7 } = req.body;
    const assessment = await Assessment.findOne({ _id: assessmentId, userId: req.userId });
    if (!assessment) return res.status(404).json({ error: "Assessment not found" });

    const weights = { High: 3, Medium: 2, Low: 1 };
    const totalWeight = assessment.results.reduce((sum, r) => sum + weights[r.gapLevel], 0);
    const totalMinutes = dailyHours * 60 * days;

    // Sort highest-priority gaps first and assign across upcoming days
    const sorted = [...assessment.results].sort((a, b) => weights[b.gapLevel] - weights[a.gapLevel]);
    const tasks = sorted.map((item, idx) => {
      const durationMinutes = Math.max(
        20,
        Math.round(((weights[item.gapLevel] / totalWeight) * totalMinutes) / 5) * 5
      );
      const scheduledDate = new Date();
      scheduledDate.setDate(scheduledDate.getDate() + (idx % days));

      return {
        topic: item.topic,
        priority: item.gapLevel,
        durationMinutes,
        scheduledDate,
        completed: false,
      };
    });

    const plan = await StudyPlan.create({
      userId: req.userId,
      assessmentId: assessment._id,
      subject: assessment.subject,
      dailyHours,
      tasks,
    });

    res.status(201).json(plan);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all study plans for the logged-in user
router.get("/", auth, async (req, res) => {
  try {
    const plans = await StudyPlan.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(plans);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle a study task's completed status
router.patch("/:planId/tasks/:taskId", auth, async (req, res) => {
  try {
    const plan = await StudyPlan.findOne({ _id: req.params.planId, userId: req.userId });
    if (!plan) return res.status(404).json({ error: "Study plan not found" });

    const task = plan.tasks.id(req.params.taskId);
    if (!task) return res.status(404).json({ error: "Task not found" });

    task.completed = !task.completed;
    await plan.save();
    res.json(plan);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;