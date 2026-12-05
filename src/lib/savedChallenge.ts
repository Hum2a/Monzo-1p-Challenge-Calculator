import { parseISO } from "date-fns";
import { getMonthlyChallengeTotal, monthlyChallengeSchema } from "./monthlyChallenge";
import { dateToDayNumber } from "./pennyChallenge";
import { shareParamsSchema } from "./validation";

export function getSavedMonthlyTotal(state: unknown, month: string) {
  const saved = shareParamsSchema.safeParse(state);
  if (!saved.success || !saved.data.challengeStart) return null;

  const { challengeStart, challengeLength = 364, basePence, switchDay, switchDate, switchBasePence } = saved.data;
  const day = switchDay !== undefined
    ? Math.min(switchDay, challengeLength)
    : switchDate && dateToDayNumber(parseISO(switchDate), {
      startDate: parseISO(challengeStart),
      challengeLengthDays: challengeLength,
    });
  const input = monthlyChallengeSchema.safeParse({
    month,
    challengeStart,
    challengeLength,
    basePence,
    rateSwitch: day && switchBasePence !== undefined ? { day, basePence: switchBasePence } : undefined,
  });

  return input.success ? getMonthlyChallengeTotal(input.data) : null;
}
