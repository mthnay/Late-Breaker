import { describe, expect, it } from "vitest";
import { paymentReminderLeadHours } from "@/lib/registrations";

describe("payment reminder timing", () => {
  it("goes out 2 days before the due time when the period allows", () => {
    expect(paymentReminderLeadHours(3)).toBe(48); // 1 day after registering
    expect(paymentReminderLeadHours(7)).toBe(48);
  });
  it("goes out halfway through short periods", () => {
    expect(paymentReminderLeadHours(2)).toBe(24);
    expect(paymentReminderLeadHours(1)).toBe(12);
  });
});
