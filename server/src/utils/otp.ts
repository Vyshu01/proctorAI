import { createHash, randomInt, timingSafeEqual } from "crypto";

export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
export const OTP_MAX_SENDS_PER_WINDOW = 5;
export const OTP_SEND_WINDOW_MS = 15 * 60 * 1000;

export type OtpChannel = "email" | "phone";

export function normalizePhone(raw: string): string | null {
  const trimmed = String(raw || "").trim().replace(/[\s()-]/g, "");
  if (/^\+[1-9]\d{7,14}$/.test(trimmed)) return trimmed;
  if (/^91[6-9]\d{9}$/.test(trimmed)) return `+${trimmed}`;
  if (/^0[6-9]\d{9}$/.test(trimmed)) return `+91${trimmed.slice(1)}`;
  if (/^[6-9]\d{9}$/.test(trimmed)) return `+91${trimmed}`;
  return null;
}

export function maskPhone(phone: string): string {
  if (phone.length < 6) return "******";
  return `${phone.slice(0, 3)}******${phone.slice(-2)}`;
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const visible = local.slice(0, 1);
  return `${visible}***@${domain}`;
}

export function generateOtpCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function hashOtp(code: string, pepper: string): string {
  return createHash("sha256").update(`${pepper}:${code}`).digest("hex");
}

export function otpMatches(code: string, hash: string, pepper: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(hash)) return false;
  const actual = Buffer.from(hashOtp(code, pepper), "hex");
  const expected = Buffer.from(hash, "hex");
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

export function isOtpExpired(expiresAt: Date, now = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}

export function attemptsRemaining(attempts: number, max = OTP_MAX_ATTEMPTS): boolean {
  return attempts < max;
}
