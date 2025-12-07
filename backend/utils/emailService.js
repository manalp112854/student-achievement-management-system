// Lazy load nodemailer to handle cases where it's not installed
let nodemailer = null;

const loadNodemailer = async () => {
  if (nodemailer !== null) return nodemailer; // Already tried loading

  try {
    console.log("[Email Service] Loading nodemailer...");
    const nodemailerModule = await import("nodemailer");
    nodemailer = nodemailerModule.default || nodemailerModule;
    console.log("[Email Service] ✅ nodemailer loaded successfully");
    return nodemailer;
  } catch (error) {
    console.error(
      "[Email Service] ❌ nodemailer not installed. Email functionality will be disabled."
    );
    console.error("[Email Service] Install with: npm install nodemailer");
    nodemailer = false; // Mark as failed to load
    return null;
  }
};

// Create transporter (configure based on your email service)
// For development, you can use Gmail or other SMTP services
const createTransporter = async () => {
  // Try to load nodemailer if not already loaded
  const nm = await loadNodemailer();
  if (!nm) {
    return null;
  }

  // If email credentials are not set, return null (emails won't be sent)
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn(
      "[Email Service] ⚠️ Email credentials not configured. Emails will not be sent."
    );
    console.warn(
      "[Email Service] Please set EMAIL_USER and EMAIL_PASS in your .env file"
    );
    console.warn(
      `[Email Service] EMAIL_USER: ${
        process.env.EMAIL_USER ? "Set" : "Not set"
      }`
    );
    console.warn(
      `[Email Service] EMAIL_PASS: ${
        process.env.EMAIL_PASS ? "Set" : "Not set"
      }`
    );
    return null;
  }

  console.log(
    `[Email Service] Email credentials found. Using service: ${
      process.env.EMAIL_SERVICE || "gmail"
    }`
  );

  return nm.createTransport({
    service: process.env.EMAIL_SERVICE || "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

export const sendEmail = async (to, subject, text, html) => {
  try {
    console.log(`[Email Service] Attempting to send email to: ${to}`);
    console.log(`[Email Service] Subject: ${subject}`);

    const transporter = await createTransporter();
    if (!transporter) {
      const errorMsg = `[Email not sent - no config] To: ${to}, Subject: ${subject}`;
      console.warn(errorMsg);
      console.warn(
        `[Email Service] Check if nodemailer is installed and EMAIL_USER/EMAIL_PASS are set`
      );
      return { success: false, message: "Email service not configured" };
    }

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to,
      subject,
      text,
      html: html || text,
    };

    console.log(
      `[Email Service] Sending email from: ${process.env.EMAIL_USER}`
    );
    const info = await transporter.sendMail(mailOptions);
    console.log(
      `[Email Service] ✅ Email sent successfully! Message ID: ${info.messageId}`
    );
    console.log(`[Email Service] Response: ${JSON.stringify(info.response)}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("[Email Service] ❌ Error sending email:", error);
    console.error("[Email Service] Error details:", {
      message: error.message,
      code: error.code,
      command: error.command,
      response: error.response,
    });
    return { success: false, error: error.message };
  }
};

export const sendApprovalNotification = async (achievement, user) => {
  const achievementTitle = achievement.title;
  const userName = user.name;
  const userRole = user.role;

  let subject, text, html;

  if (userRole === "student") {
    subject = "Congratulations! Your Achievement Has Been Approved";
    text = `Congratulations ${userName}! Your achievement "${achievementTitle}" has been approved. You can now view and share it.`;
    html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #10b981;">Congratulations!</h2>
        <p>Dear ${userName},</p>
        <p>Your achievement <strong>"${achievementTitle}"</strong> has been approved. You can now view and share it.</p>
        <p>Thank you for your contribution!</p>
      </div>
    `;
  } else if (userRole === "professor") {
    subject = "Professor Achievement Approved";
    text = `We are pleased to inform you that Professor ${userName}'s achievement "${achievementTitle}" has been approved. Congratulations!`;
    html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #3b82f6;">Achievement Approved</h2>
        <p>We are pleased to inform you that Professor ${userName}'s achievement <strong>"${achievementTitle}"</strong> has been approved. Congratulations!</p>
      </div>
    `;
  } else if (userRole === "campus") {
    subject = "Campus Achievement Approved";
    text = `Celebrate the success of our campus! A new campus achievement "${achievementTitle}" has been approved.`;
    html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #8b5cf6;">Campus Achievement Approved</h2>
        <p>Celebrate the success of our campus! A new campus achievement <strong>"${achievementTitle}"</strong> has been approved.</p>
      </div>
    `;
  }

  return await sendEmail(user.email, subject, text, html);
};

export const sendAchievementAnnouncement = async (
  achievement,
  user,
  recipientRole
) => {
  const achievementTitle = achievement.title;
  const userName = user.name;
  const userRole = user.role;

  let subject, text, html;

  if (userRole === "student") {
    subject = `Congratulations to ${userName} on This Achievement!`;
    text = `Congratulations to ${userName} on their achievement "${achievementTitle}"!`;
    html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #10b981;">Congratulations to ${userName}!</h2>
        <p>We're excited to share that ${userName} has achieved: <strong>"${achievementTitle}"</strong></p>
        <p>Congratulations on this wonderful accomplishment!</p>
      </div>
    `;
  } else if (userRole === "professor") {
    subject = `Professor ${userName}'s Achievement Approved`;
    text = `We are pleased to inform you that Professor ${userName}'s achievement "${achievementTitle}" has been approved. Congratulations!`;
    html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #3b82f6;">Professor Achievement Approved</h2>
        <p>We are pleased to inform you that Professor ${userName}'s achievement <strong>"${achievementTitle}"</strong> has been approved. Congratulations!</p>
      </div>
    `;
  } else if (userRole === "campus") {
    subject = "New Campus Achievement Approved";
    text = `Celebrate the success of our campus! A new campus achievement "${achievementTitle}" has been approved.`;
    html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #8b5cf6;">Campus Achievement Approved</h2>
        <p>Celebrate the success of our campus! A new campus achievement <strong>"${achievementTitle}"</strong> has been approved.</p>
      </div>
    `;
  }

  return await sendEmail(user.email, subject, text, html);
};
