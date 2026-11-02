import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  attemptsRemaining,
  hashOtp,
  isOtpExpired,
  maskEmail,
  maskPhone,
  normalizePhone,
  otpMatches,
  OTP_MAX_ATTEMPTS,
} from "./otp.js";

describe("TC-OTP: phone normalization and code checks", () => {
  it("accepts an Indian 10-digit mobile and stores it as +91", () => {
    assert.equal(normalizePhone("9876543210"), "+919876543210");
    assert.equal(normalizePhone("09876543210"), "+919876543210");
    assert.equal(normalizePhone("+1 415 555 2671"), "+14155552671");
  });

  it("rejects short or non-mobile numbers", () => {
    assert.equal(normalizePhone("12345"), null);
    assert.equal(normalizePhone("5876543210"), null);
    assert.equal(normalizePhone(""), null);
  });

  it("stores a hash and rejects a reused, wrong, or empty code", () => {
    const pepper = "test-pepper";
    const hash = hashOtp("123456", pepper);
    assert.notEqual(hash, "123456");
    assert.equal(otpMatches("123456", hash, pepper), true);
    assert.equal(otpMatches("000000", hash, pepper), false);
    assert.equal(otpMatches("123456", "", pepper), false);
    assert.equal(otpMatches("123456", hash, "other-pepper"), false);
  });

  it("treats a code as expired at the exact expiry time", () => {
    const expires = new Date("2026-11-01T10:00:00.000Z");
    assert.equal(isOtpExpired(expires, new Date("2026-11-01T09:59:59.000Z")), false);
    assert.equal(isOtpExpired(expires, expires), true);
  });

  it("stops accepting guesses after the attempt cap", () => {
    assert.equal(attemptsRemaining(OTP_MAX_ATTEMPTS - 1), true);
    assert.equal(attemptsRemaining(OTP_MAX_ATTEMPTS), false);
  });

  it("masks destinations used in API responses", () => {
    assert.equal(maskPhone("+919876543210"), "+91******10");
    assert.equal(maskEmail("student@college.edu"), "s***@college.edu");
  });
});
