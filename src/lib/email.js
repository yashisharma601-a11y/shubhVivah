import nodemailer from "nodemailer";

/**
 * Creates and returns a Nodemailer transporter configured with environment variables.
 */
export function getEmailTransporter() {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = parseInt(process.env.SMTP_PORT || "587", 10);
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  const user = process.env.SMTP_USER || process.env.EMAIL_USER;
  const pass = process.env.SMTP_PASS || process.env.SMTP_PASSWORD || process.env.EMAIL_PASS || process.env.EMAIL_PASSWORD;

  if (!user || !pass) {
    throw new Error(
      "SMTP credentials not configured. Please set SMTP_USER and SMTP_PASS in your environment (.env)."
    );
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: process.env.NODE_ENV === "production",
    },
  });
}

/**
 * Generates an elegant, luxury-branded HTML email template for password reset OTP.
 */
function getPasswordResetEmailTemplate({ userName, otpCode }) {
  const brandGold = "#D6B875";
  const brandDarkPlum = "#241321";
  const brandAccent = "#B08D45";
  const lightBg = "#FAF6F0";
  const textDark = "#2C2028";
  const textMuted = "#665038";

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Password Reset OTP - ShubhVivah</title>
</head>
<body style="margin: 0; padding: 0; background-color: ${lightBg}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: ${textDark};">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: ${lightBg}; padding: 30px 15px;">
    <tr>
      <td align="center">
        <!-- Main Card Container -->
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 560px; background-color: #FFFFFF; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.06); border: 1px solid #EADBCC;">
          
          <!-- Header Banner -->
          <tr>
            <td align="center" style="background: linear-gradient(135deg, ${brandDarkPlum} 0%, #3D1C38 100%); padding: 35px 25px; border-bottom: 2px solid ${brandAccent};">
              <h1 style="margin: 0; font-family: 'Playfair Display', Georgia, serif; font-size: 28px; font-weight: 700; color: #F8F1E5; letter-spacing: 2px;">
                SHUBHVIVAH
              </h1>
              <p style="margin: 6px 0 0; font-size: 11px; text-transform: uppercase; letter-spacing: 3px; color: ${brandGold};">
                India's Premier Luxury Wedding Marketplace
              </p>
            </td>
          </tr>

          <!-- Content Body -->
          <tr>
            <td style="padding: 35px 35px 25px;">
              <h2 style="margin: 0 0 12px; font-size: 20px; color: ${brandDarkPlum}; font-weight: 600;">
                Password Reset Verification
              </h2>
              <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: ${textMuted};">
                Hello ${userName ? `<strong>${userName}</strong>` : "Member"},
              </p>
              <p style="margin: 0 0 25px; font-size: 14px; line-height: 1.6; color: ${textDark};">
                We received a request to reset the password for your ShubhVivah account. Please use the 6-digit verification code below to authorize your new password:
              </p>

              <!-- OTP Code Display Box -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 25px 0;">
                <tr>
                  <td align="center" style="background-color: #FDF9F3; border: 2px dashed ${brandAccent}; border-radius: 16px; padding: 22px;">
                    <span style="display: block; font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: ${brandAccent}; font-weight: 700; margin-bottom: 8px;">
                      Your Verification Code (OTP)
                    </span>
                    <span style="display: block; font-family: 'Courier New', Courier, monospace; font-size: 36px; font-weight: 800; letter-spacing: 10px; color: ${brandDarkPlum};">
                      ${otpCode}
                    </span>
                    <span style="display: block; font-size: 12px; color: #8A6D3B; margin-top: 8px;">
                      ⏱️ Valid for <strong>5 minutes only</strong>
                    </span>
                  </td>
                </tr>
              </table>

              <!-- Security Notices -->
              <div style="background-color: #FFF9E6; border-left: 4px solid ${brandAccent}; border-radius: 4px; padding: 12px 15px; margin: 25px 0 15px;">
                <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #7A5B1A;">
                  <strong>Security Advisory:</strong> ShubhVivah support staff will never ask you for this OTP code. Never share this code with anyone.
                </p>
              </div>

              <p style="margin: 20px 0 0; font-size: 13px; line-height: 1.5; color: ${textMuted};">
                If you did not initiate this password reset request, you can safely ignore this email — your existing password will remain secure and unchanged.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="background-color: #F8F4EE; padding: 22px 25px; border-top: 1px solid #EADBCC; font-size: 11px; color: #8C7867;">
              <p style="margin: 0 0 6px;">
                © ${new Date().getFullYear()} ShubhVivah. All rights reserved.
              </p>
              <p style="margin: 0;">
                Connaught Place, New Delhi &amp; BKC, Mumbai • Contact: support@shubhvivah.com
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * Sends a password reset OTP to the user's registered email address.
 * Throws an Error if email delivery fails.
 */
export async function sendPasswordResetEmail({ toEmail, userName, otpCode }) {
  if (!toEmail) {
    throw new Error("Recipient email address is required.");
  }

  const transporter = getEmailTransporter();
  const from =
    process.env.SMTP_FROM ||
    process.env.EMAIL_FROM ||
    (process.env.SMTP_USER
      ? `"ShubhVivah Support" <${process.env.SMTP_USER}>`
      : '"ShubhVivah Support" <support@shubhvivah.com>');

  const subject = "ShubhVivah — Your Password Reset Verification Code";
  const html = getPasswordResetEmailTemplate({ userName, otpCode });
  const text = `Hello ${userName || "Member"},\n\nYour ShubhVivah password reset verification code is: ${otpCode}\n\nThis code is valid for 5 minutes only.\nIf you did not request a password reset, please ignore this email.\n\n— Team ShubhVivah`;

  const mailOptions = {
    from,
    to: toEmail,
    subject,
    text,
    html,
  };

  const info = await transporter.sendMail(mailOptions);
  console.log(`[Email Service] Password reset OTP delivered to ${toEmail}. Message ID: ${info.messageId}`);
  return { success: true, messageId: info.messageId };
}
