/**
 * Zod validation for all inputs: query params, form inputs, localStorage.
 * Never trust external input.
 */

import { z } from "zod";

const MAX_YEAR = 2100;
const MIN_YEAR = 2020;

/** Parse and validate date string (YYYY-MM-DD) */
export const dateStringSchema = z.iso.date();

/** Challenge length: 364 or 365 */
export const challengeLengthSchema = z
  .union([z.literal(364), z.literal(365)])
  .default(364);

/** Base pence per day (typically 1) */
export const basePenceSchema = z.number().int().min(1).max(100).default(1);

/** Number of days (for "next N days") */
export const numDaysSchema = z.number().int().min(1).max(365);

/** Month 1-12 */
export const monthSchema = z.number().int().min(1).max(12);

/** Year */
export const yearSchema = z.number().int().min(MIN_YEAR).max(MAX_YEAR);

/** Mode type */
export const modeSchema = z.enum(["next-n", "month", "custom"]);

/** Share link / URL query params - strict validation */
export const shareParamsSchema = z.object({
  mode: modeSchema.optional().default("next-n"),
  n: z.coerce.number().int().min(1).max(365).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  months: z.union([
    z.string().transform((s) => s.split(",").map(Number).filter((n) => n >= 1 && n <= 12)),
    z.array(z.coerce.number().int().min(1).max(12)),
  ]).optional(),
  year: z.coerce.number().int().min(MIN_YEAR).max(MAX_YEAR).optional(),
  start: dateStringSchema.optional(),
  end: dateStringSchema.optional(),
  challengeStart: dateStringSchema.optional(),
  challengeLength: z.coerce.number().int().min(364).max(365).optional(),
  basePence: z.coerce.number().int().min(1).max(100).optional(),
  firstDayOffset: z.coerce.number().int().min(1).max(365).optional(),
  switchDay: z.coerce.number().int().min(1).max(365).optional(),
  switchDate: dateStringSchema.optional(),
  switchBasePence: z.coerce.number().int().min(1).max(100).optional(),
});

export type ShareParams = z.infer<typeof shareParamsSchema>;

/** Saved state for API - strict validation of state object */
export const savedStateSchema = z.object({
  name: z.string().max(100).optional(),
  state: shareParamsSchema,
});

export const signInEmailSchema = z.string().trim().max(254).email().toLowerCase();

export const signInDestinationSchema = z.enum(["/", "/account"]).catch("/");

/** Account monthly email prefs */
export const emailPrefsSchema = z.object({
  monthlyEmailEnabled: z.boolean(),
  challengeStart: dateStringSchema.nullable().optional(),
  challengeLength: z.union([z.literal(364), z.literal(365)]),
  basePence: z.number().int().min(1).max(100),
  switchDay: z.number().int().min(1).max(365).nullable().optional(),
  switchBasePence: z.number().int().min(1).max(100).nullable().optional(),
}).refine(({ switchDay, switchBasePence, challengeLength }) => (
  switchDay == null ? switchBasePence == null : switchBasePence != null && switchDay <= challengeLength
), {
  path: ["switchDay"],
  message: "Choose a rate and a switch day within the challenge",
});

export type EmailPrefs = z.infer<typeof emailPrefsSchema>;

/** Validate URLSearchParams into ShareParams */
export function parseShareParams(
  searchParams: URLSearchParams | Record<string, string | undefined>
): ShareParams {
  const params: Record<string, string> = {};
  const set = (k: string, v: string) => {
    if (v !== "" && v !== undefined) params[k] = v;
  };
  if (searchParams instanceof URLSearchParams) {
    searchParams.forEach((v, k) => set(k, v));
  } else {
    Object.entries(searchParams).forEach(([k, v]) => {
      if (typeof v === "string") set(k, v);
    });
  }
  return shareParamsSchema.parse(params);
}

/** Safe parse - returns null if invalid */
export function safeParseShareParams(
  searchParams: URLSearchParams | Record<string, string | undefined>
): ShareParams | null {
  try {
    return parseShareParams(searchParams);
  } catch {
    return null;
  }
}
