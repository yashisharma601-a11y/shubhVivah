import { NextResponse } from "next/server";
import { findUserByEmailOrPhone, setUserResetOtp } from "@/lib/db";
import { generateSecureOtp, generateOtpSalt, hashOtp } from "@/lib/otp";
import { sendPasswordResetEmail } from "@/lib/email";

function maskEmail(email) {
  if (!email) return "";
  const [name, domain] = email.split("@");
  if (!domain) return email;
  const maskedName =
    name.length <= 2
      ? name[0] + "*"
      : name.slice(0, 2) + "*".repeat(Math.max(1, name.length - 2));
  return `${maskedName}@${domain}`;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { identifier } = body;

    if (!identifier || !identifier.trim()) {
      return NextResponse.json(
        { success: false, message: "Please enter your registered Email Address or Mobile Number." },
        { status: 400 }
      );
    }

    const trimmed = identifier.trim().toLowerCase();
    const user = await findUserByEmailOrPhone(trimmed);

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "No registered account found with this Email Address or Mobile Number.",
        },
        { status: 404 }
      );
    }

    if (!user.email) {
      return NextResponse.json(
        {
          success: false,
          message: "No registered email address found for this account. Please contact support.",
        },
        { status: 400 }
      );
    }

    // Rate Limiting / Resend cooldown: 60 seconds
    if (user.reset_otp_sent_at) {
      const elapsedMs = Date.now() - new Date(user.reset_otp_sent_at).getTime();
      if (elapsedMs < 60 * 1000) {
        const remainingSeconds = Math.ceil((60 * 1000 - elapsedMs) / 1000);
        return NextResponse.json(
          {
            success: false,
            message: `Please wait ${remainingSeconds} second(s) before requesting a new verification code.`,
            cooldown: remainingSeconds,
          },
          { status: 429 }
        );
      }
    }

    // Generate secure 6-digit OTP and 5-minute expiration
    const otp = generateSecureOtp();
    const salt = generateOtpSalt();
    const hashedOtp = hashOtp(otp, salt);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes validity

    // Store hashed OTP in database
    await setUserResetOtp(user.id, hashedOtp, salt, expiresAt);

    // Send OTP via configured SMTP / Nodemailer email service
    try {
      await sendPasswordResetEmail({
        toEmail: user.email,
        userName: user.name,
        otpCode: otp,
      });
    } catch (emailErr) {
      console.error("[ForgotPassword] Failed to deliver OTP email:", emailErr.message);
      return NextResponse.json(
        {
          success: false,
          message:
            "Failed to send verification email. Please check that SMTP email settings are configured or contact platform support.",
        },
        { status: 500 }
      );
    }

    // Return success to frontend WITHOUT exposing the OTP
    return NextResponse.json({
      success: true,
      message: `A 6-digit verification code has been sent to your registered email (${maskEmail(user.email)}). Please check your inbox.`,
      user_identifier: user.email,
      cooldown: 60,
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to process request. Please try again." },
      { status: 500 }
    );
  }
}
