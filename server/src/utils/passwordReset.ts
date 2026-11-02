import { createHash, randomBytes, timingSafeEqual } from "crypto";

export const RESET_TTL_MS = 30 * 60 * 1000;

export function createResetToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashResetToken(token: string, pepper: string): string {
  return createHash("sha256").update(`${pepper}:reset:${token}`).digest("hex");
}

export function resetTokenMatches(token: string, hash: string, pepper: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(hash)) return false;
  const actual = Buffer.from(hashResetToken(token, pepper), "hex");
  const expected = Buffer.from(hash, "hex");
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

export function isResetExpired(expiresAt: Date, now = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}
