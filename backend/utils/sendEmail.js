
const nodemailer = require("nodemailer");

const sendEmail = async (to, subject, html) => {
    try {
        const transporter = nodemailer.createTransport({
            host: "smtp.gmail.com",
            port: 465,
            secure: true,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS?.replace(/\s/g, "")
            }
        });

        await transporter.verify();

        const info = await transporter.sendMail({
            from: `"CampusConnect AI" <${process.env.EMAIL_USER}>`,
            to,
            subject,
            html
        });

        console.log("OTP email sent:", info.messageId);
        return true;

    } catch (error) {
        console.error("Email sending failed:", error.message);
        return false;
    }
};

module.exports = sendEmail;
