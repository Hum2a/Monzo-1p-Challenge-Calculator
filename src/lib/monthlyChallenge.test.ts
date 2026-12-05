import { describe, expect, it } from "vitest";
import { getMonthlyChallengeTotal, monthlyChallengeSchema } from "./monthlyChallenge";

describe("monthly challenge totals", () => {
  it("uses the London month and the calculator defaults", () => {
    const now = new Date("2027-06-30T23:30:00Z");
    expect(getMonthlyChallengeTotal(monthlyChallengeSchema.parse({}), now)).toMatchObject({
      month: "2027-07",
      challengeStart: "2027-01-01",
      challengeLength: 364,
      basePence: 1,
      totalPence: 6107,
      totalGBP: "£61.07",
    });
  });

  it("clips the month to the challenge and applies a mid-month rate change", () => {
    const input = monthlyChallengeSchema.parse({
      month: "2028-02",
      challengeStart: "2028-02-25",
      rateSwitch: { day: 3, basePence: 2 },
    });
    expect(getMonthlyChallengeTotal(input)).toMatchObject({ dayCount: 5, totalPence: 27 });
  });

  it("returns zero for months outside the specified challenge", () => {
    const input = monthlyChallengeSchema.parse({ month: "2027-12", challengeStart: "2026-01-01" });
    expect(getMonthlyChallengeTotal(input)).toMatchObject({ dayCount: 0, totalGBP: "£0.00" });
  });

  it.each([
    { month: "2027-13" },
    { challengeStart: "2027-02-29" },
    { basePence: 1.5 },
    { rateSwitch: { day: 2 } },
    { rateSwitch: { day: 365, basePence: 2 } },
  ])("rejects invalid settings %j", (input) => {
    expect(monthlyChallengeSchema.safeParse(input).success).toBe(false);
  });
});
