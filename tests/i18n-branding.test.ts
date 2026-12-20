import { describe, expect, it } from "vitest";
import { APP_CONTACT_PHONES, APP_NAME } from "@/lib/branding";
import { getLocaleMeta, isLocale } from "@/lib/i18n/locales";

describe("branding + locales", () => {
  it("keeps HRMS contact branding", () => {
    expect(APP_NAME).toBe("HRMS");
    expect(APP_CONTACT_PHONES.length).toBe(2);
  });

  it("accepts only supported locales", () => {
    expect(isLocale("en")).toBe(true);
    expect(isLocale("ur")).toBe(true);
    expect(isLocale("ar")).toBe(true);
    expect(isLocale("fr")).toBe(false);
    expect(getLocaleMeta("ur").dir).toBe("rtl");
  });
});
