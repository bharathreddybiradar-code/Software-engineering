const mongoose = require("mongoose");

const topicSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true, index: true },
    topicName: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    estimatedDuration: { type: Number, default: 60 }, // minutes
    status: {
      type: String,
      enum: ["Not Started", "In Progress", "Completed"],
      default: "Not Started",
    },
    latestRating: { type: Number, min: 1, max: 5, default: null },
    latestClassification: {
      type: String,
      enum: ["Weak", "Needs Revision", "Strong", "Unassessed"],
      default: "Unassessed",
    },
    lastAssessedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Topic", topicSchema);