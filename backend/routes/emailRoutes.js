import { Router } from "express";
import { authenticate, authorize } from "../middleware/authMiddleware.js";
import { sendEmail } from "../utils/emailService.js";

const router = Router();

// Test email endpoint (admin only)
router.post("/test", authenticate, authorize("admin"), async (req, res) => {
  try {
    const { to, subject, text } = req.body;

    if (!to) {
      return res
        .status(400)
        .json({ message: "Email address (to) is required" });
    }

    const result = await sendEmail(
      to,
      subject || "Test Email from Achievement System",
      text ||
        "This is a test email from the Student Achievement Management System."
    );

    if (result.success) {
      res.json({
        success: true,
        message: "Test email sent successfully",
        messageId: result.messageId,
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.message || result.error || "Failed to send email",
      });
    }
  } catch (error) {
    console.error("Error in test email endpoint:", error);
    res.status(500).json({
      success: false,
      message: "Error sending test email",
      error: error.message,
    });
  }
});

// Check email configuration
router.get("/config", authenticate, authorize("admin"), (req, res) => {
  const hasNodemailer =
    process.env.npm_package_dependencies_nodemailer !== undefined;
  const hasEmailUser = !!process.env.EMAIL_USER;
  const hasEmailPass = !!process.env.EMAIL_PASS;
  const emailService = process.env.EMAIL_SERVICE || "gmail";

  res.json({
    nodemailerInstalled: hasNodemailer,
    emailUserConfigured: hasEmailUser,
    emailPassConfigured: hasEmailPass,
    emailService,
    fullyConfigured: hasEmailUser && hasEmailPass,
  });
});

export default router;
