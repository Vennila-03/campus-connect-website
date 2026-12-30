
const pool = require("../config/db");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const sendEmail = require("../utils/sendEmail");

// SEND OTP
const sendOTP = async (req, res) => {
    try {
        const {
            full_name,
            email,
            password,
            role,
            college_name
        } = req.body;

        if (!full_name || !email || !password || !role) {
            return res.status(400).json({
                success: false,
                message: "Please fill all required fields"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Check whether this email is already registered
        const existingUser = await pool.query(
            "SELECT id FROM users WHERE LOWER(TRIM(email)) = $1",
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Email already registered. Please log in."
            });
        }

        // Generate OTP
        const otp = crypto.randomInt(100000, 1000000).toString();
        const expiresAt = new Date(Date.now() + 60 * 1000);

        // Hash password before temporary storage
        const hashedPassword = await bcrypt.hash(password, 10);

        // Store details temporarily, not in users table
        await pool.query(
            `INSERT INTO email_verifications
            (full_name, email, password, role, college_name, otp, otp_expiry)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            ON CONFLICT (email)
            DO UPDATE SET
                full_name = EXCLUDED.full_name,
                password = EXCLUDED.password,
                role = EXCLUDED.role,
                college_name = EXCLUDED.college_name,
                otp = EXCLUDED.otp,
                otp_expiry = EXCLUDED.otp_expiry`,
            [
                full_name.trim(),
                normalizedEmail,
                hashedPassword,
                role,
                college_name || null,
                otp,
                expiresAt
            ]
        );

        // Send OTP
        const emailSent = await sendEmail(
            normalizedEmail,
            "CampusConnect AI - Email Verification",
            `<h2>CampusConnect AI</h2>
             <p>Your verification OTP is:</p>
             <h1>${otp}</h1>
             <p>This OTP expires in 1 minute.</p>`
        );

        if (!emailSent) {
            await pool.query(
                "DELETE FROM email_verifications WHERE email = $1",
                [normalizedEmail]
            );

            return res.status(500).json({
                success: false,
                message: "OTP could not be sent. Please try again."
            });
        }

        return res.json({
            success: true,
            message: "OTP sent successfully. Please check your email."
        });

    } catch (error) {
        console.error("Send OTP error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to send OTP"
        });
    }
};


// VERIFY OTP AND CREATE ACCOUNT
const verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return res.status(400).json({
                success: false,
                message: "Email and OTP are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const result = await pool.query(
            `SELECT * FROM email_verifications
             WHERE email = $1
             AND otp = $2
             AND otp_expiry > NOW()`,
            [normalizedEmail, otp.trim()]
        );

        if (result.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired OTP"
            });
        }

        const user = result.rows[0];

        // Create account only after successful OTP verification
        await pool.query(
            `INSERT INTO users
            (full_name, email, password, role, college_name, is_verified)
            VALUES ($1, $2, $3, $4, $5, TRUE)`,
            [
                user.full_name,
                user.email,
                user.password,
                user.role,
                user.college_name
            ]
        );

        // Remove temporary verification record
        await pool.query(
            "DELETE FROM email_verifications WHERE email = $1",
            [normalizedEmail]
        );

        return res.json({
            success: true,
            message: "Email verified! Your account has been created."
        });

    } catch (error) {
        console.error("Verify OTP error:", error);

        return res.status(500).json({
            success: false,
            message: "Account creation failed"
        });
    }
};
// SEND PASSWORD RESET OTP
const sendResetOTP = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email is required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await pool.query(
            "SELECT id FROM users WHERE LOWER(TRIM(email)) = $1 AND is_verified = TRUE",
            [normalizedEmail]
        );

        if (user.rows.length === 0) {
            return res.json({
                success: true,
                message: "If the account exists, an OTP will be sent."
            });
        }

        const otp = crypto.randomInt(100000, 1000000).toString();
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

        await pool.query(
            `INSERT INTO password_resets (email, otp, otp_expiry)
             VALUES ($1, $2, $3)
             ON CONFLICT (email)
             DO UPDATE SET otp = EXCLUDED.otp,
                           otp_expiry = EXCLUDED.otp_expiry`,
            [normalizedEmail, otp, expiresAt]
        );

        const emailSent = await sendEmail(
            normalizedEmail,
            "CampusConnect AI - Password Reset",
            `<h2>CampusConnect AI</h2>
             <p>Your password reset OTP is:</p>
             <h1>${otp}</h1>
             <p>This OTP expires in 5 minutes.</p>`
        );

        if (!emailSent) {
            await pool.query(
                "DELETE FROM password_resets WHERE email = $1",
                [normalizedEmail]
            );

            return res.status(500).json({
                success: false,
                message: "OTP could not be sent. Please try again."
            });
        }

        return res.json({
            success: true,
            message: "If the account exists, an OTP will be sent."
        });

    } catch (error) {
        console.error("Send reset OTP error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to send reset OTP"
        });
    }
};
// VERIFY PASSWORD RESET OTP
const verifyResetOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return res.status(400).json({
                success: false,
                message: "Email and OTP are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const result = await pool.query(
            `SELECT * FROM password_resets
             WHERE email = $1
             AND otp = $2
             AND otp_expiry > NOW()`,
            [normalizedEmail, otp.trim()]
        );

        if (result.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired OTP"
            });
        }

        return res.json({
            success: true,
            message: "OTP verified successfully"
        });

    } catch (error) {
        console.error("Verify reset OTP error:", error);

        return res.status(500).json({
            success: false,
            message: "OTP verification failed"
        });
    }
};
// RESET PASSWORD
const resetPassword = async (req, res) => {
    try {
        const { email, otp, newPassword } = req.body;

        if (!email || !otp || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const result = await pool.query(
            `SELECT id FROM password_resets
             WHERE email = $1
             AND otp = $2
             AND otp_expiry > NOW()`,
            [normalizedEmail, otp.trim()]
        );

        if (result.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired OTP"
            });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await pool.query(
            "UPDATE users SET password = $1 WHERE LOWER(TRIM(email)) = $2",
            [hashedPassword, normalizedEmail]
        );

        await pool.query(
            "DELETE FROM password_resets WHERE email = $1",
            [normalizedEmail]
        );

        return res.json({
            success: true,
            message: "Password reset successfully. Please log in."
        });

    } catch (error) {
        console.error("Reset password error:", error);

        return res.status(500).json({
            success: false,
            message: "Password reset failed"
        });
    }
};
module.exports = {
    sendOTP,
    verifyOTP,
    sendResetOTP,
    verifyResetOTP,
    resetPassword
};