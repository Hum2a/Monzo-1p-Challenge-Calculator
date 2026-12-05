import { afterEach, expect, it, vi } from "vitest";
import { runMonthlyTransferEmails } from "./monthlyTransferEmail";

const { findMany, createMany } = vi.hoisted(() => ({ findMany: vi.fn(), createMany: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { user: { findMany }, reminderDelivery: { createMany } } }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

it("records accepted email delivery and skips it on a monthly retry", async () => {
  vi.stubEnv("AUTH_RESEND_KEY", "test");
  const sendEmail = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
  vi.stubGlobal("fetch", sendEmail);
  findMany.mockResolvedValueOnce([{
    id: "test-user", email: "reminder@example.com", monthlyEmailEnabled: true,
    challengeStart: "2028-02-25", challengeLength: 365, basePence: 1,
    switchDay: 3, switchBasePence: 2,
  }]).mockResolvedValueOnce([]);

  expect(await runMonthlyTransferEmails(2, 2028)).toEqual({ sent: 1, skipped: 0, errors: 0 });
  expect(await runMonthlyTransferEmails(2, 2028)).toEqual({ sent: 0, skipped: 0, errors: 0 });
  expect(findMany).toHaveBeenLastCalledWith(expect.objectContaining({
    where: expect.objectContaining({ reminderDeliveries: { none: { month: "2028-02" } } }),
  }));
  expect(sendEmail).toHaveBeenCalledTimes(1);
  expect(sendEmail).toHaveBeenCalledWith("https://api.resend.com/emails", expect.objectContaining({
    headers: expect.objectContaining({ "Idempotency-Key": "monthly/test-user/2028-02" }),
    body: expect.stringContaining("£0.27"),
  }));
  expect(createMany).toHaveBeenCalledWith({ data: [{ userId: "test-user", month: "2028-02" }], skipDuplicates: true });
});
