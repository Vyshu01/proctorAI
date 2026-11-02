import { describe, expect, it } from "vitest";
import { checkPasswordCriteria, isPasswordValid } from "./api";

describe("TC-UI-AUTH: password criteria badges", () => {
  it("marks Admin@1234 as fully valid", () => {
    const criteria = checkPasswordCriteria("Admin@1234");
    expect(isPasswordValid(criteria)).toBe(true);
    expect(criteria).toEqual({
      minLength: true,
      hasUpper: true,
      hasLower: true,
      hasNumber: true,
      hasSpecial: true,
    });
  });

  it("fails a short lowercase password", () => {
    const criteria = checkPasswordCriteria("abc");
    expect(isPasswordValid(criteria)).toBe(false);
    expect(criteria.minLength).toBe(false);
    expect(criteria.hasUpper).toBe(false);
    expect(criteria.hasNumber).toBe(false);
    expect(criteria.hasSpecial).toBe(false);
  });
});
