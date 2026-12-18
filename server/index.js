const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

// Middleware
app.use(
  cors({
    origin: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json());

// Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/subjects", require("./routes/subjects"));
app.use("/api/topics", require("./routes/topics"));
app.use("/api/assessments", require("./routes/assessment"));
app.use("/api/study-sessions", require("./routes/studySessions"));
app.use("/api/notifications", require("./routes/notifications"));
app.use("/api", require("./routes/analytics"));
app.use("/api/ai", require("./routes/ai"));

// Test route
// Health check route (for Render & cron-job.org)
app.get("/", (req, res) => {
  res.status(200).json({ status: "ok", message: "Gap2Grow API is running" });
});

// Connect to MongoDB
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected successfully"))
  .catch((err) => console.error("MongoDB connection error:", err.message));

// Bind on 0.0.0.0 with Render's recommended 120s timeouts
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
server.keepAliveTimeout = 120000;
server.headersTimeout = 120000;

process.on("unhandledRejection", (err) => {
  console.error("Unhandled Rejection:", err.message);
});