import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateEmail, validatePassword } from "./security.js";

describe("TC-AUTH: email and password rules", () => {
  it("accepts a valid student email", () => {
    assert.equal(validateEmail("student@college.edu"), true);
  });

  it("rejects missing or malformed emails", () => {
    assert.equal(validateEmail(""), false);
    assert.equal(validateEmail("not-an-email"), false);
    assert.equal(validateEmail("a@b"), false);
  });

  it("accepts Admin@1234 style passwords", () => {
    const result = validatePassword("Admin@1234");
    assert.equal(result.isValid, true);
    assert.equal(result.errors.length, 0);
  });

  it("rejects a weak password and lists each missing rule", () => {
    const result = validatePassword("weak");
    assert.equal(result.isValid, false);
    assert.ok(result.errors.length >= 3);
  });
});
