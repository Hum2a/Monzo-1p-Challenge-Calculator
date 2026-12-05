import { format, parseISO } from "date-fns";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { SiteShell } from "@/components/SiteShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { db } from "@/lib/db";
import { calendarMonthSchema, getCurrentLondonMonth } from "@/lib/monthlyChallenge";
import { getSavedMonthlyTotal } from "@/lib/savedChallenge";

export default async function AccountPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/signin?destination=%2Faccount");

  const params = await searchParams;
  const requestedMonth = calendarMonthSchema.safeParse(params.month);
  const requestedPlan = z.string().min(1).max(128).safeParse(params.plan);
  const month = requestedMonth.success ? requestedMonth.data : getCurrentLondonMonth();
  const plans = await db.savedState.findMany({
    where: { userId: session.user.id },
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    select: { id: true, name: true, state: true },
  });
  const plan = params.plan === undefined
    ? plans.find(({ name }) => name === "Default") ?? plans[0]
    : plans.find(({ id }) => requestedPlan.success && id === requestedPlan.data);
  const total = plan ? getSavedMonthlyTotal(plan.state, month) : null;

  return (
    <SiteShell compact>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-8">
        <h1 className="text-2xl font-bold">My account</h1>
        <Card>
          <CardContent className="space-y-5 pt-5">
            <h2 className="text-xl font-semibold">Monthly savings from your saved plan</h2>
            {plans.length === 0 ? (
              <p>Set up your challenge in the calculator and choose <strong>Save to account</strong>.</p>
            ) : (
              <>
                <form method="get" className="flex flex-wrap items-end gap-3">
                  <label className="grid flex-1 gap-1 text-sm font-medium">
                    Saved plan
                    <select name="plan" defaultValue={plan?.id ?? ""} required className="h-10 rounded-md border border-input bg-background px-3">
                      <option value="" disabled>Choose a plan</option>
                      {plans.map((saved) => <option key={saved.id} value={saved.id}>{saved.name ?? "Saved plan"}</option>)}
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm font-medium">
                    Month
                    <Input name="month" type="month" defaultValue={month} required />
                  </label>
                  <Button type="submit">Calculate</Button>
                </form>
                {params.month !== undefined && !requestedMonth.success ? (
                  <p role="alert">Choose a valid month to calculate your savings.</p>
                ) : total ? (
                  <div className="space-y-1" role="status">
                    <p>{format(parseISO(`${total.month}-01`), "MMMM yyyy")}</p>
                    <p className="text-3xl font-bold">{total.totalGBP}</p>
                    <p className="text-sm text-muted-foreground">
                      {total.dayCount} challenge days · Starts {total.challengeStart} · {total.challengeLength} days · +{total.basePence}p/day
                      {total.rateSwitch && `, then +${total.rateSwitch.basePence}p/day from day ${total.rateSwitch.day}`}
                    </p>
                  </div>
                ) : (
                  <p role="status">{plan ? "Open the calculator and save this plan again with your challenge start date." : "Choose one of your saved plans."}</p>
                )}
              </>
            )}
            <Button asChild variant="outline"><Link href="/#calculator">Open calculator</Link></Button>
          </CardContent>
        </Card>
      </div>
    </SiteShell>
  );
}
