import crypto from "crypto";

/**
 * Generates a cryptographically secure 6-digit numeric OTP.
 */
export function generateSecureOtp() {
  return crypto.randomInt(100000, 1000000).toString();
}

/**
 * Generates a cryptographically random salt.
 */
export function generateOtpSalt() {
  return crypto.randomBytes(16).toString("hex");
}

/**
 * Hashes a 6-digit OTP using HMAC SHA-256 with a salt.
 */
export function hashOtp(otp, salt) {
  return crypto.createHmac("sha256", salt).update(String(otp).trim()).digest("hex");
}

/**
 * Performs a constant-time comparison of an entered OTP against the stored hash.
 */
export function verifyOtp(enteredOtp, storedHash, salt) {
  if (!enteredOtp || !storedHash || !salt) return false;
  try {
    const enteredHash = hashOtp(enteredOtp, salt);
    const enteredBuffer = Buffer.from(enteredHash, "hex");
    const storedBuffer = Buffer.from(storedHash, "hex");

    if (enteredBuffer.length !== storedBuffer.length) return false;
    return crypto.timingSafeEqual(enteredBuffer, storedBuffer);
  } catch (err) {
    console.error("OTP verification error:", err);
    return false;
  }
}
