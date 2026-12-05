import { describe, expect, it } from "vitest";
import { getSavedMonthlyTotal } from "./savedChallenge";

describe("monthly savings from a saved plan", () => {
  it("uses the saved start and rate for the requested month", () => {
    expect(getSavedMonthlyTotal({ challengeStart: "2027-01-15", challengeLength: 365, basePence: 2 }, "2027-02"))
      .toMatchObject({ totalPence: 1764, totalGBP: "£17.64", dayCount: 28 });
  });

  it("includes a saved rate change, including older date-only saves", () => {
    const state = { challengeStart: "2028-02-25", switchBasePence: 2 };
    expect(getSavedMonthlyTotal({ ...state, switchDay: 3 }, "2028-02")?.totalPence).toBe(27);
    expect(getSavedMonthlyTotal({ ...state, switchDate: "2028-02-27" }, "2028-02")?.totalPence).toBe(27);
  });

  it("requires a saved start date and valid settings", () => {
    expect(getSavedMonthlyTotal({ basePence: 2 }, "2027-02")).toBeNull();
    expect(getSavedMonthlyTotal({ challengeStart: "2027-02-29" }, "2027-02")).toBeNull();
  });
});
