const express = require("express");
const Subject = require("../models/subject");
const Topic = require("../models/topic");
const Assessment = require("../models/assessment");
const StudySession = require("../models/studySession");
const auth = require("../middleware/auth");

const router = express.Router();

router.get("/dashboard", auth, async (req, res) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date(startOfToday);
    endOfToday.setDate(endOfToday.getDate() + 1);

    const [subjects, topics, sessions] = await Promise.all([
      Subject.find({ userId: req.userId }),
      Topic.find({ userId: req.userId }).populate("subjectId", "subjectName"),
      StudySession.find({ userId: req.userId })
        .populate("subjectId", "subjectName")
        .populate("topicId", "topicName")
        .sort({ studyDate: 1, startTime: 1 }),
    ]);

    const completedTopics = topics.filter((t) => t.status === "Completed").length;
    const pendingTopics = topics.length - completedTopics;
    const weakTopicList = topics.filter((t) => t.latestClassification === "Weak");
    const overallProgress = topics.length ? Math.round((completedTopics / topics.length) * 100) : 0;

    const todayTasks = sessions.filter(
      (s) => s.studyDate >= startOfToday && s.studyDate < endOfToday
    );
    const upcomingTasks = sessions
      .filter((s) => s.studyDate >= endOfToday && s.status === "Pending")
      .slice(0, 5);
    // Calculate consecutive-day study streak from Completed sessions
    const completedDays = new Set(
      sessions
        .filter((s) => s.status === "Completed")
        .map((s) => new Date(s.studyDate).toISOString().slice(0, 10))
    );

    let studyStreak = 0;
    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    // If nothing completed today yet, start checking from yesterday
    if (!completedDays.has(cursor.toISOString().slice(0, 10))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (completedDays.has(cursor.toISOString().slice(0, 10))) {
      studyStreak++;
      cursor.setDate(cursor.getDate() - 1);
    }

    res.json({
      totalSubjects: subjects.length,
      totalTopics: topics.length,
      weakTopics: weakTopicList.length,
      completedTopics,
      pendingTopics,
      overallProgress,
        studyStreak,
      todayTasks,
      upcomingTasks,
      weakTopicList,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/analytics/overview", auth, async (req, res) => {
  try {
    const [topics, sessions, assessments, subjects] = await Promise.all([
      Topic.find({ userId: req.userId }),
      StudySession.find({ userId: req.userId }),
      Assessment.find({ userId: req.userId }).sort({ assessedAt: 1 }),
      Subject.find({ userId: req.userId }),
    ]);

    const completedTopics = topics.filter((t) => t.status === "Completed").length;
    const pendingTopics = topics.length - completedTopics;
    const overallProgress = topics.length ? Math.round((completedTopics / topics.length) * 100) : 0;

    const completedSessions = sessions.filter((s) => s.status === "Completed").length;
    const pendingSessions = sessions.length - completedSessions;
    const weakTopics = topics.filter((t) => t.latestClassification === "Weak").length;

    // Calculate most improved subjects from assessment rating changes
    const byTopic = {};
    assessments.forEach((a) => {
      const k = a.topicId.toString();
      if (!byTopic[k]) byTopic[k] = { subjectId: a.subjectId.toString(), first: a.rating, last: a.rating };
      else byTopic[k].last = a.rating;
    });

    const subjectGain = {};
    Object.values(byTopic).forEach(({ subjectId, first, last }) => {
      subjectGain[subjectId] = (subjectGain[subjectId] || 0) + (last - first);
    });

    const mostImprovedSubjects = subjects
      .map((s) => ({ subjectName: s.subjectName, gain: subjectGain[s._id.toString()] || 0 }))
      .filter((s) => s.gain > 0)
      .sort((a, b) => b.gain - a.gain);

    res.json({
      overallProgress,
      totalTopics: topics.length,
      completedTopics,
      pendingTopics,
      totalSessions: sessions.length,
      completedSessions,
      pendingSessions,
      weakTopics,
      mostImprovedSubjects,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/analytics/subjects", auth, async (req, res) => {
  try {
    const [subjects, topics] = await Promise.all([
      Subject.find({ userId: req.userId }),
      Topic.find({ userId: req.userId }),
    ]);

    const data = subjects.map((s) => {
      const sTopics = topics.filter((t) => t.subjectId.toString() === s._id.toString());
      const completed = sTopics.filter((t) => t.status === "Completed").length;
      return {
        subjectId: s._id,
        subjectName: s.subjectName,
        total: sTopics.length,
        completed,
        progress: sTopics.length ? Math.round((completed / sTopics.length) * 100) : 0,
      };
    });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/analytics/assessments", auth, async (req, res) => {
  try {
    const topics = await Topic.find({ userId: req.userId });
    const distribution = [1, 2, 3, 4, 5].map((r) => ({
      rating: `Rating ${r}`,
      count: topics.filter((t) => t.latestRating === r).length,
    }));
    const classifications = {
      Weak: topics.filter((t) => t.latestClassification === "Weak").length,
      "Needs Revision": topics.filter((t) => t.latestClassification === "Needs Revision").length,
      Strong: topics.filter((t) => t.latestClassification === "Strong").length,
      Unassessed: topics.filter((t) => t.latestClassification === "Unassessed").length,
    };
    res.json({ distribution, classifications });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/analytics/study-time", auth, async (req, res) => {
  try {
    const sessions = await StudySession.find({ userId: req.userId });
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const daySessions = sessions.filter((s) => new Date(s.studyDate).toISOString().slice(0, 10) === iso);
      days.push({
        day: d.toLocaleDateString("en", { weekday: "short" }),
        scheduled: daySessions.length,
        completed: daySessions.filter((s) => s.status === "Completed").length,
      });
    }
    res.json(days);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;