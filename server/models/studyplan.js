const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
  topic: { type: String, required: true },
  priority: { type: String, enum: ["High", "Medium", "Low"], required: true },
  durationMinutes: { type: Number, required: true },
  scheduledDate: { type: Date, required: true },
  completed: { type: Boolean, default: false },
});

const studyPlanSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assessmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Assessment", required: true },
    subject: { type: String, required: true },
    dailyHours: { type: Number, default: 2 },
    tasks: [taskSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("StudyPlan", studyPlanSchema);
