
const cron = require("node-cron");
const db = require("../config/db");
const sendEmail = require("./sendEmail");
let isSendingReminders = false;

// CHECK AND SEND DUE EVENT REMINDERS
const sendDueReminders = async () => {
    if (isSendingReminders) return;
     isSendingReminders = true;
  try {
    const result = await db.query(`
      SELECT
        er.id,
        er.reminder_type,
        u.email,
        u.full_name,
        e.event_title,
        e.event_date,
        e.event_time,
        e.venue
      FROM event_reminders er
      JOIN users u ON er.student_id = u.id
      JOIN events e ON er.event_id = e.id
      WHERE er.is_sent = FALSE
        AND er.reminder_time <= NOW()
        AND EXISTS (
          SELECT 1
          FROM registrations r
          WHERE r.student_id = er.student_id
            AND r.event_id = er.event_id
            AND r.registration_status = 'completed'
        )
      ORDER BY er.reminder_time ASC
    `);

    for (const reminder of result.rows) {
      const reminderMessages = {
  "2_days": "Your event is in 2 days!",
  "1_day": "Your event is tomorrow!",
  "30_minutes": "Your event starts in 30 minutes!",
  "20_minutes": "Your event starts in 20 minutes!",
  "10_minutes": "Your event starts in 10 minutes!"
};

const reminderMessage =
  reminderMessages[reminder.reminder_type] || "Your event is coming soon!";

      const emailHTML = `
        <h2>Hello ${reminder.full_name || "Student"}!</h2>
        <h3>CampusConnect AI - Event Reminder</h3>
        <p><b>${reminderMessage}</b></p>
        <p><b>Event:</b> ${reminder.event_title}</p>
        <p><b>Date:</b> ${reminder.event_date}</p>
        <p><b>Time:</b> ${reminder.event_time || "Not specified"}</p>
        <p><b>Venue:</b> ${reminder.venue || "Not specified"}</p>
        <p>Get ready and don't miss your event!</p>
        <p>Team CampusConnect AI</p>
      `;

      const emailSent = await sendEmail(
        reminder.email,
        `CampusConnect AI - Event Reminder`,
        emailHTML
      );

      if (emailSent) {
        await db.query(
          `UPDATE event_reminders
           SET is_sent = TRUE,
               sent_at = NOW()
           WHERE id = $1 AND is_sent = FALSE`,
          [reminder.id]
        );

        console.log(`Reminder email sent for reminder ID ${reminder.id}`);
      }
    }
    } catch (error) {
    console.error("Reminder scheduler error:", error);
  } finally {
    isSendingReminders = false;
  }
};

// CHECK EVERY MINUTE
cron.schedule("* * * * *", sendDueReminders);

// ALSO CHECK WHEN BACKEND STARTS
sendDueReminders();

console.log("Event reminder scheduler started.");

