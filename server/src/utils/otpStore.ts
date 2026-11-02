import { prisma } from "../prisma.js";
import { deliverOtp, type DeliveryMode } from "./otpDelivery.js";
import {
  OTP_MAX_ATTEMPTS,
  OTP_MAX_SENDS_PER_WINDOW,
  OTP_RESEND_COOLDOWN_MS,
  OTP_SEND_WINDOW_MS,
  OTP_TTL_MS,
  attemptsRemaining,
  generateOtpCode,
  hashOtp,
  isOtpExpired,
  otpMatches,
  type OtpChannel,
} from "./otp.js";

function pepper(): string {
  return process.env.OTP_PEPPER || process.env.JWT_SECRET || "proctor_ai_secure_jwt_secret_key_2026_x99";
}

export class OtpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function issueOtp(email: string, channel: OtpChannel, destination: string): Promise<DeliveryMode> {
  const since = new Date(Date.now() - OTP_SEND_WINDOW_MS);
  const recent = await prisma.emailOtp.findMany({
    where: { email, channel, createdAt: { gte: since } },
    orderBy: { createdAt: "desc" },
  });

  const pending = recent.filter((row) => !row.verified);
  if (pending.length >= OTP_MAX_SENDS_PER_WINDOW) {
    throw new OtpError(429, "Too many verification codes. Please wait 15 minutes and try again.");
  }

  const latestPending = pending[0];
  if (latestPending && Date.now() - latestPending.createdAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
    throw new OtpError(429, "Please wait a minute before requesting another code.");
  }

  const code = generateOtpCode();
  // Send first. A failed SMS must not start the one-minute lock.
  const delivery = await deliverOtp(channel, destination, code);

  await prisma.emailOtp.updateMany({
    where: { email, channel, verified: false },
    data: { verified: true },
  });

  await prisma.emailOtp.create({
    data: {
      email,
      channel,
      otp: "",
      otpHash: hashOtp(code, pepper()),
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    },
  });

  return delivery;
}

export async function verifyOtp(email: string, channel: OtpChannel, code: string): Promise<void> {
  const record = await prisma.emailOtp.findFirst({
    where: { email, channel, verified: false },
    orderBy: { createdAt: "desc" },
  });

  if (!record || isOtpExpired(record.expiresAt) || !record.otpHash) {
    throw new OtpError(400, "Invalid or expired code. Request a new one.");
  }

  if (!attemptsRemaining(record.attempts)) {
    throw new OtpError(429, "Too many incorrect attempts. Request a new code.");
  }

  const matches = otpMatches(String(code || "").trim(), record.otpHash, pepper());
  if (!matches) {
    const nextAttempts = record.attempts + 1;
    await prisma.emailOtp.update({
      where: { id: record.id },
      data: {
        attempts: nextAttempts,
        verified: nextAttempts >= OTP_MAX_ATTEMPTS,
      },
    });
    throw new OtpError(400, "Invalid or expired code. Request a new one.");
  }

  await prisma.emailOtp.update({
    where: { id: record.id },
    data: { verified: true },
  });
}
