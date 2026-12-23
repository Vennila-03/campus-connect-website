
const express = require("express");
const cors = require("cors");
require("dotenv").config();
require("./utils/reminderScheduler");

const db = require("./config/db");
const authRoutes = require("./routes/auth");
const eventRoutes = require("./routes/events");

const app = express();
const otpRoutes = require("./routes/otp");
const aiRoutes = require("./routes/aiRoutes");
const reminderRoutes = require("./routes/reminders");

app.use(cors());
app.use(express.json());
app.use("/api/otp", otpRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/reminders", reminderRoutes);

app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/stats", require("./routes/stats"));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to CampusConnect AI"
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "Backend is running",
    project: "CampusConnect AI"
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`CampusConnect AI backend running on port ${PORT}`);
});
