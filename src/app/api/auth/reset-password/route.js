import { NextResponse } from "next/server";
import { findUserByEmailOrPhone, updateUserPassword, verifyUserResetOtp } from "@/lib/db";
import { hashPassword } from "@/lib/auth";

export async function POST(request) {
  try {
    const body = await request.json();
    const { identifier, otp, password } = body;

    if (!identifier || !identifier.trim()) {
      return NextResponse.json(
        { success: false, message: "Registered Email or Mobile Number is required." },
        { status: 400 }
      );
    }

    if (!otp || !otp.trim()) {
      return NextResponse.json(
        { success: false, message: "Please enter the 6-digit verification code received in your email." },
        { status: 400 }
      );
    }

    const cleanOtp = otp.trim().replace(/\s/g, "");
    if (!/^\d{6}$/.test(cleanOtp)) {
      return NextResponse.json(
        { success: false, message: "Verification code must be exactly 6 digits." },
        { status: 400 }
      );
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        { success: false, message: "New password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const user = await findUserByEmailOrPhone(identifier.trim().toLowerCase());
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Account not found." },
        { status: 404 }
      );
    }

    // Verify OTP against stored HMAC SHA-256 hash & check 5-minute expiry
    const verification = await verifyUserResetOtp(user.id, cleanOtp);
    if (!verification.isValid) {
      return NextResponse.json(
        { success: false, message: verification.message },
        { status: 400 }
      );
    }

    // Hash new password securely
    const { hash, salt } = hashPassword(password);

    // Update password and invalidate the OTP so it cannot be reused
    await updateUserPassword(user.id, hash, salt);

    return NextResponse.json({
      success: true,
      message: "Password reset successful! You can now log in with your new password.",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to reset password. Please try again." },
      { status: 500 }
    );
  }
}
