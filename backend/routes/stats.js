const express = require("express");
const router = express.Router();
const db = require("../config/db");

router.get("/member-count", async (req, res) => {
    try {
        const result = await db.query(`
            SELECT
                COUNT(*) FILTER (
                    WHERE role = 'student'
                    AND is_verified = TRUE
                ) AS total_students,

                COUNT(*) FILTER (
                    WHERE role = 'college'
                    AND is_verified = TRUE
                ) AS total_colleges
            FROM users
        `);

        res.json({
            success: true,
            totalStudents: Number(result.rows[0].total_students),
            totalColleges: Number(result.rows[0].total_colleges)
        });

    } catch (error) {
        console.error("Member count error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to fetch member counts"
        });
    }
});

module.exports = router;