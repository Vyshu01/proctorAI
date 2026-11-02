import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hashResetToken, isResetExpired, resetTokenMatches, RESET_TTL_MS } from "./passwordReset.js";

describe("TC-RESET: password reset tokens", () => {
  it("stores a hash instead of the raw link token", () => {
    const pepper = "test-pepper";
    const token = "abc123token";
    const hash = hashResetToken(token, pepper);
    assert.notEqual(hash, token);
    assert.equal(resetTokenMatches(token, hash, pepper), true);
    assert.equal(resetTokenMatches("other", hash, pepper), false);
    assert.equal(resetTokenMatches(token, hash, "other-pepper"), false);
  });

  it("rejects a token at the exact expiry time", () => {
    const expires = new Date("2026-11-01T12:00:00.000Z");
    assert.equal(isResetExpired(expires, new Date(expires.getTime() - 1)), false);
    assert.equal(isResetExpired(expires, expires), true);
  });

  it("uses a 30 minute lifetime", () => {
    assert.equal(RESET_TTL_MS, 30 * 60 * 1000);
  });
});
