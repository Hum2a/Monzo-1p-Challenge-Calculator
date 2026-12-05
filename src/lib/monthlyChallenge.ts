import { parseISO } from "date-fns";
import { z } from "zod";
import { computeForMonth, formatPenceAsGBP } from "./pennyChallenge.ts";
import { basePenceSchema, challengeLengthSchema } from "./validation.ts";

export const calendarMonthSchema = z.string().regex(/^[1-9]\d{3}-(0[1-9]|1[0-2])$/);

export const monthlyChallengeSchema = z.strictObject({
  month: calendarMonthSchema.optional()
    .describe("Calendar month (YYYY-MM). Defaults to the current month in Europe/London."),
  challengeStart: z.iso.date().optional().describe("Day 1 (YYYY-MM-DD). Defaults to 1 January of the target year."),
  challengeLength: challengeLengthSchema.describe("364 or 365 days. Defaults to 364."),
  basePence: basePenceSchema.describe("Starting daily increment in integer pence. Defaults to 1."),
  rateSwitch: z.strictObject({
    day: z.number().int().min(1).max(365).describe("First challenge day at the new rate."),
    basePence: basePenceSchema.removeDefault().describe("New daily increment in integer pence."),
  }).optional(),
}).refine(({ rateSwitch, challengeLength }) => !rateSwitch || rateSwitch.day <= challengeLength, {
  path: ["rateSwitch", "day"],
  message: "The rate change must be within the challenge",
});

const londonMonth = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  year: "numeric",
  month: "2-digit",
});

export function getCurrentLondonMonth(now = new Date()) {
  return londonMonth.format(now).split("/").reverse().join("-");
}

export function getMonthlyChallengeTotal(input: z.output<typeof monthlyChallengeSchema>, now = new Date()) {
  const targetMonth = input.month ?? getCurrentLondonMonth(now);
  const [year, month] = targetMonth.split("-").map(Number);
  const challengeStart = input.challengeStart ?? `${year}-01-01`;
  const result = computeForMonth(month, year, {
    startDate: parseISO(challengeStart),
    challengeLengthDays: input.challengeLength,
    basePence: input.basePence,
    switchDay: input.rateSwitch?.day,
    switchBasePence: input.rateSwitch?.basePence,
  });
  const totalPence = result?.totalPence ?? 0;

  return {
    month: targetMonth,
    challengeStart,
    challengeLength: input.challengeLength,
    basePence: input.basePence,
    rateSwitch: input.rateSwitch ?? null,
    dayCount: result?.dayCount ?? 0,
    totalPence,
    totalGBP: formatPenceAsGBP(totalPence),
  };
}
