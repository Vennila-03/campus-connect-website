
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

// GET REMINDERS FOR THE LOGGED-IN STUDENT
router.get("/", authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT
        er.id,
        er.event_id,
        er.reminder_type,
        er.reminder_time,
        er.is_sent,
        er.is_read,
        e.event_title,
        e.event_date,
        e.event_time,
        e.venue
       FROM event_reminders er
       JOIN events e ON er.event_id = e.id
       WHERE er.student_id = $1
       ORDER BY er.reminder_time ASC`,
      [req.user.id]
    );

    res.json({
      success: true,
      reminders: result.rows
    });
  } catch (error) {
    console.error("Reminder loading error:", error);
    res.status(500).json({
      success: false,
      message: "Could not load reminders"
    });
  }
});

// MARK REMINDER AS READ
router.put("/:id/read", authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `UPDATE event_reminders
       SET is_read = TRUE
       WHERE id = $1 AND student_id = $2
       RETURNING *`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Reminder not found"
      });
    }

    res.json({
      success: true,
      message: "Reminder marked as read"
    });
  } catch (error) {
    console.error("Reminder update error:", error);
    res.status(500).json({
      success: false,
      message: "Could not update reminder"
    });
  }
});

module.exports = router;
