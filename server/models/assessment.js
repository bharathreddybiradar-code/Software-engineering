const mongoose = require("mongoose");

const assessmentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true },
    topicId: { type: mongoose.Schema.Types.ObjectId, ref: "Topic", required: true, index: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    classification: {
      type: String,
      enum: ["Weak", "Needs Revision", "Strong"],
      required: true,
    },
    assessedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Assessment", assessmentSchema);