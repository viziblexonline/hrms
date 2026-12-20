import { describe, expect, it } from "vitest";
import {
  getPasswordChecks,
  getPasswordStrength,
  isStrongPassword,
} from "@/lib/password";

describe("password rules", () => {
  it("rejects short or simple passwords", () => {
    expect(isStrongPassword("abc")).toBe(false);
    expect(isStrongPassword("password")).toBe(false);
    expect(getPasswordStrength("abc").label).toBe("Weak");
  });

  it("accepts a strong password", () => {
    expect(isStrongPassword("Admin@123")).toBe(true);
    expect(getPasswordChecks("Admin@123").every((c) => c.ok)).toBe(true);
    expect(getPasswordStrength("Admin@123").label).toBe("Strong");
  });
});
