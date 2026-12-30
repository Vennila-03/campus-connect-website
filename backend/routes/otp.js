const express = require("express");
const router = express.Router();

const {
    sendOTP,
    verifyOTP,
    sendResetOTP,
    verifyResetOTP,
    resetPassword
} = require("../controllers/otpController");

// Signup OTP
router.post("/send-otp", sendOTP);
router.post("/verify-otp", verifyOTP);

// Forgot Password OTP
router.post("/send-reset-otp", sendResetOTP);
router.post("/verify-reset-otp", verifyResetOTP);
router.post("/reset-password", resetPassword);

module.exports = router;