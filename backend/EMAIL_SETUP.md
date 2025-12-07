# Email Configuration Guide

## Setup Instructions

To enable email notifications, you need to configure email credentials in your `.env` file.

### 1. Install nodemailer (if not already installed)

```bash
cd backend
npm install nodemailer
```

### 2. Configure Email in .env file

Add these variables to your `backend/.env` file:

```env
# Email Configuration
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_SERVICE=gmail
```

### 3. Gmail Setup (Recommended)

If using Gmail, you need to:

1. **Enable 2-Step Verification** on your Google account
2. **Generate an App Password**:
   - Go to Google Account settings
   - Security → 2-Step Verification → App passwords
   - Generate a new app password for "Mail"
   - Use this 16-character password as `EMAIL_PASS`

### 4. Other Email Services

For other email services, update `EMAIL_SERVICE`:

- **Outlook/Hotmail**: `EMAIL_SERVICE=hotmail`
- **Yahoo**: `EMAIL_SERVICE=yahoo`
- **Custom SMTP**: Configure manually in `emailService.js`

### 5. Test Email Configuration

After setting up, you can test the email configuration:

**Using Admin Dashboard:**

- Login as admin
- Use the test email endpoint: `POST /api/email/test`
- Or check configuration: `GET /api/email/config`

**Using cURL:**

```bash
curl -X POST http://localhost:5000/api/email/test \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"to": "test@example.com", "subject": "Test", "text": "Test email"}'
```

### 6. Troubleshooting

**Check server logs** for email-related messages:

- `[Email Service]` prefix indicates email service logs
- Look for warnings about missing configuration
- Check for error messages when sending emails

**Common Issues:**

1. **"nodemailer not installed"**

   - Run: `npm install nodemailer` in the backend directory

2. **"Email credentials not configured"**

   - Check that `EMAIL_USER` and `EMAIL_PASS` are set in `.env`
   - Restart the server after adding environment variables

3. **"Authentication failed"**

   - For Gmail: Make sure you're using an App Password, not your regular password
   - Check that 2-Step Verification is enabled

4. **"Connection timeout"**
   - Check your internet connection
   - Verify firewall settings
   - Try a different email service

### 7. Email Types Sent

The system sends emails for:

- Achievement approval notifications (to achievement owner)
- Achievement announcements (to all users when an achievement is approved)

### 8. Disable Email (Optional)

If you don't want to send emails, you can leave `EMAIL_USER` and `EMAIL_PASS` unset. The system will log warnings but continue to function normally.
