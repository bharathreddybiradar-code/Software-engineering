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
app.get("/", (req, res) => {
  res.json({ message: "Learning Gap & Study Planner API is running" });
});

// Connect to MongoDB and start server
const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected successfully");
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  });