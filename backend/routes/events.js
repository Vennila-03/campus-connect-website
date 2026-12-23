const express = require("express");
const router = express.Router();
const db = require("../config/db");
const jwt = require("jsonwebtoken");

// VERIFY LOGIN
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Please login first"
    });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired login"
    });
  }
};


// GET ALL EVENTS WITH COLLEGE NAME AND REGISTRATION COUNT
router.get("/", async (req, res) => {
  try {
    const result = await db.query(`
      SELECT events.*,
        users.college_name,
        (
          SELECT COUNT(*)
          FROM registrations
          WHERE registrations.event_id = events.id
        )::int AS registration_count
      FROM events
      JOIN users ON events.college_id = users.id
      WHERE events.event_date >= CURRENT_DATE
      ORDER BY events.created_at DESC
    `);

    res.json({
      success: true,
      events: result.rows
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Could not load events"
    });
  }
});


// COLLEGE PUBLISHES EVENT
router.post("/", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "college") {
      return res.status(403).json({
        success: false,
        message: "Only colleges can publish events"
      });
    }

    const {
      event_title,
      category,
      description,
      eligibility,
      event_date,
      event_time,
      registration_deadline,
      venue,
      participation_type,
      registration_fee,
      max_team_members,
      coordinator_name,
      coordinator_phone,
      coordinator_email,
      registration_link,
      contact_email,
      poster_url
    } = req.body;

    if (!event_title || !category || !description || !event_date || !event_time) {
      return res.status(400).json({
        success: false,
        message: "Please fill all required event details"
      });
    }

    if (!registration_link) {
      return res.status(400).json({
        success: false,
        message: "External registration link is required"
      });
    }

    const result = await db.query(
      `INSERT INTO events (
        college_id,
        event_title,
        category,
        description,
        eligibility,
        event_date,
        event_time,
        registration_deadline,
        venue,
        participation_type,
        registration_fee,
        max_team_members,
        coordinator_name,
        coordinator_phone,
        coordinator_email,
        registration_link,
        contact_email,
        poster_url
      )
      VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,
        $10,$11,$12,$13,$14,$15,$16,$17,$18
      )
      RETURNING *`,
      [
        req.user.id,
        event_title,
        category,
        description,
        eligibility || null,
        event_date,
        event_time,
        registration_deadline || null,
        venue || null,
        participation_type || null,
        registration_fee || 0,
        max_team_members || 1,
        coordinator_name || null,
        coordinator_phone || null,
        coordinator_email || null,
        registration_link,
        contact_email || null,
        poster_url || null
      ]
    );

    res.status(201).json({
      success: true,
      message: "Event published successfully",
      event: result.rows[0]
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Event publishing failed"
    });
  }
});


// COLLEGE ADMIN: EDIT PUBLISHED EVENT (MAXIMUM 2 TIMES)
router.put("/:id", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "college") {
      return res.status(403).json({
        success: false,
        message: "Only college admins can edit events."
      });
    }

    const eventId = req.params.id;

    const {
      event_title,
      category,
      description,
      eligibility,
      event_date,
      event_time,
      registration_deadline,
      venue,
      participation_type,
      registration_fee,
      max_team_members,
      coordinator_name,
      coordinator_phone,
      coordinator_email,
      registration_link,
      contact_email,
      poster_url
    } = req.body;

    // CHECK EVENT OWNERSHIP AND EDIT COUNT
    const existing = await db.query(
      `SELECT id, edit_count
       FROM events
       WHERE id = $1 AND college_id = $2`,
      [eventId, req.user.id]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Event not found."
      });
    }

    if (Number(existing.rows[0].edit_count) >= 2) {
      return res.status(403).json({
        success: false,
        message: "You have reached the maximum limit of 2 edits."
      });
    }

    // UPDATE EVENT
    const result = await db.query(
      `UPDATE events SET
        event_title = $1,
        category = $2,
        description = $3,
        eligibility = $4,
        event_date = $5,
        event_time = $6,
        registration_deadline = $7,
        venue = $8,
        participation_type = $9,
        registration_fee = $10,
        max_team_members = $11,
        coordinator_name = $12,
        coordinator_phone = $13,
        coordinator_email = $14,
        registration_link = $15,
        contact_email = $16,
        poster_url = $17,
        edit_count = edit_count + 1
       WHERE id = $18
       AND college_id = $19
       AND edit_count < 2
       RETURNING *`,
      [
        event_title,
        category,
        description,
        eligibility || null,
        event_date,
        event_time || null,
        registration_deadline || null,
        venue || null,
        participation_type || null,
        Number(registration_fee) || 0,
        Number(max_team_members) || 1,
        coordinator_name || null,
        coordinator_phone || null,
        coordinator_email || null,
        registration_link,
        contact_email || null,
        poster_url || null,
        eventId,
        req.user.id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: "Maximum edit limit reached."
      });
    }

    // DELETE OLD UNSENT REMINDERS
    await db.query(
      `DELETE FROM event_reminders
       WHERE event_id = $1
       AND is_sent = FALSE`,
      [eventId]
    );

    // RECALCULATE REMINDERS USING UPDATED EVENT DATE AND TIME
    await db.query(
      `INSERT INTO event_reminders
       (student_id, event_id, reminder_type, reminder_time)
       SELECT
         r.student_id,
         e.id,
         schedule.reminder_type,
         (e.event_date + e.event_time) - schedule.reminder_offset
       FROM registrations r
       JOIN events e ON e.id = r.event_id
       CROSS JOIN (
         VALUES
           ('2_days', INTERVAL '2 days'),
           ('1_day', INTERVAL '1 day'),
           ('30_minutes', INTERVAL '30 minutes'),
           ('20_minutes', INTERVAL '20 minutes'),
           ('10_minutes', INTERVAL '10 minutes')
       ) AS schedule(reminder_type, reminder_offset)
       WHERE e.id = $1
         AND r.registration_status = 'completed'
         AND (e.event_date + e.event_time) - schedule.reminder_offset > NOW()
       ON CONFLICT (student_id, event_id, reminder_type) DO NOTHING`,
      [eventId]
    );

    res.json({
      success: true,
      message: "Event updated successfully.",
      event: result.rows[0]
    });

  } catch (error) {
    console.error("Event Update Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update event."
    });
  }
});


// STUDENT CONFIRMS EXTERNAL REGISTRATION
router.post("/register", verifyToken, async (req, res) => {
  try {
    // ONLY STUDENTS CAN REGISTER
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can confirm registration"
      });
    }

    // GET REQUEST DATA
    const { event_id, confirmation } = req.body;

    // VALIDATE REQUEST BEFORE DATABASE QUERY
    if (!event_id || confirmation !== true) {
      return res.status(400).json({
        success: false,
        message: "Please confirm that you completed external registration"
      });
    }

    // GET EVENT DETAILS
    const eventResult = await db.query(
      `SELECT id, registration_link, event_date, event_time
       FROM events
       WHERE id = $1
       AND event_date >= CURRENT_DATE`,
      [event_id]
    );

    if (eventResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Event not found or registration date has passed."
      });
    }

    const event = eventResult.rows[0];

    if (!event.registration_link) {
      return res.status(400).json({
        success: false,
        message: "External registration link is unavailable"
      });
    }

    // CHECK EXISTING REGISTRATION
    const existingRegistration = await db.query(
      `SELECT id
       FROM registrations
       WHERE event_id = $1
       AND student_id = $2`,
      [event_id, req.user.id]
    );

    if (existingRegistration.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "You have already confirmed registration for this event"
      });
    }

    // SAVE REGISTRATION FOR THE LOGGED-IN STUDENT
    const result = await db.query(
      `INSERT INTO registrations
       (event_id, student_id, registration_status)
       VALUES ($1, $2, 'completed')
       RETURNING *`,
      [event_id, req.user.id]
    );

    // USE ORGANIZER-ENTERED EVENT DATE AND TIME
    const eventDateTime = new Date(
      `${event.event_date}T${event.event_time}`
    );

    const now = new Date();

    // REMINDER SCHEDULE
    const reminderSchedule = [
      { type: "2_days", offset: 2 * 24 * 60 * 60 * 1000 },
      { type: "1_day", offset: 24 * 60 * 60 * 1000 },
      { type: "30_minutes", offset: 30 * 60 * 1000 },
      { type: "20_minutes", offset: 20 * 60 * 1000 },
      { type: "10_minutes", offset: 10 * 60 * 1000 }
    ];

    // CREATE REMINDERS FOR THIS STUDENT ONLY
    for (const reminder of reminderSchedule) {
      const reminderTime = new Date(
        eventDateTime.getTime() - reminder.offset
      );

      if (reminderTime > now) {
        await db.query(
          `INSERT INTO event_reminders
           (student_id, event_id, reminder_type, reminder_time)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (student_id, event_id, reminder_type)
           DO NOTHING`,
          [
            req.user.id,
            event_id,
            reminder.type,
            reminderTime
          ]
        );
      }
    }

    res.status(201).json({
      success: true,
      message: "Registration completion confirmed!",
      registration: result.rows[0]
    });

  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "You have already confirmed registration for this event"
      });
    }

    console.error("Registration Error:", error);

    res.status(500).json({
      success: false,
      message: "Registration confirmation failed"
    });
  }
});


// STUDENT: VIEW MY CONFIRMED REGISTRATIONS
router.get("/my-registrations", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can view their registrations"
      });
    }

    const result = await db.query(
      `SELECT registrations.*, events.event_title,
        events.event_date, events.event_time, events.venue,
        events.registration_link, users.college_name
       FROM registrations
       JOIN events ON registrations.event_id = events.id
       JOIN users ON events.college_id = users.id
       WHERE registrations.student_id = $1
       ORDER BY registrations.registered_at DESC`,
      [req.user.id]
    );

    res.json({
      success: true,
      registrations: result.rows
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Could not load your registrations"
    });
  }
});


// COLLEGE: VIEW PARTICIPANTS FOR ITS EVENTS
router.get("/participants", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "college") {
      return res.status(403).json({
        success: false,
        message: "Only colleges can view participants"
      });
    }

    const result = await db.query(
      `SELECT registrations.id AS registration_id,
        registrations.registration_status,
        registrations.registered_at,
        users.full_name,
        users.email,
        events.id AS event_id,
        events.event_title
       FROM registrations
       JOIN events ON registrations.event_id = events.id
       JOIN users ON registrations.student_id = users.id
       WHERE events.college_id = $1
       ORDER BY registrations.registered_at DESC`,
      [req.user.id]
    );

    res.json({
      success: true,
      participants: result.rows
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Could not load participants"
    });
  }
});


module.exports = router;