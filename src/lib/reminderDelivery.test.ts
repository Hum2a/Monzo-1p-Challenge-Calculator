import { afterEach, expect, it, vi } from "vitest";
import { runMonthlyTransferEmails } from "./monthlyTransferEmail";

const { findMany, createMany } = vi.hoisted(() => ({ findMany: vi.fn(), createMany: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { user: { findMany }, reminderDelivery: { createMany } } }));

const plan2027 = {
  id: "4x-user", email: "4x@example.com", monthlyEmailEnabled: true,
  challengeStart: "2027-01-01", challengeLength: 365, basePence: 4,
  switchDay: null, switchBasePence: null,
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

it.each([[1, "£19.84"], [2, "£50.96"], [12, "£434.00"]])(
  "sends the correct 2027 4× amount for month %i",
  async (month, amount) => {
    vi.stubEnv("AUTH_RESEND_KEY", "test");
    findMany.mockResolvedValue([plan2027]);
    const send = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", send);
    expect(await runMonthlyTransferEmails(month, 2027)).toEqual({ sent: 1, skipped: 0, errors: 0 });
    const [, { body }] = send.mock.calls[0];
    expect(JSON.parse(body)).toMatchObject({
      to: [plan2027.email],
      subject: expect.stringContaining(amount),
      text: expect.stringContaining(amount),
      html: expect.stringContaining(amount),
    });
  },
);

it("skips opted-out, incomplete and out-of-period plans without sending", async () => {
  findMany.mockResolvedValue([
    { ...plan2027, monthlyEmailEnabled: false },
    { ...plan2027, email: null },
    { ...plan2027, challengeStart: null },
    plan2027,
  ]);
  const send = vi.fn();
  vi.stubGlobal("fetch", send);
  expect(await runMonthlyTransferEmails(12, 2026)).toEqual({ sent: 0, skipped: 4, errors: 0 });
  expect(send).not.toHaveBeenCalled();
  expect(createMany).not.toHaveBeenCalled();
});

it("keeps rejected and interrupted sends eligible for retry and processes the remaining recipients", async () => {
  vi.stubEnv("AUTH_RESEND_KEY", "test");
  const second = { ...plan2027, id: "network-error", email: "network@example.com" };
  const third = { ...plan2027, id: "accepted", email: "accepted@example.com" };
  findMany.mockResolvedValueOnce([plan2027, second, third]).mockResolvedValueOnce([plan2027]);
  const send = vi.fn()
    .mockResolvedValueOnce(new Response("Too many requests", { status: 429 }))
    .mockRejectedValueOnce(new Error("Network error"))
    .mockResolvedValue(new Response(null, { status: 200 }));
  vi.stubGlobal("fetch", send);
  expect(await runMonthlyTransferEmails(1, 2027)).toEqual({ sent: 1, skipped: 0, errors: 2 });
  expect(createMany).toHaveBeenCalledTimes(1);
  expect(createMany).toHaveBeenCalledWith(expect.objectContaining({ data: [{ userId: third.id, month: "2027-01" }] }));
  expect(await runMonthlyTransferEmails(1, 2027)).toEqual({ sent: 1, skipped: 0, errors: 0 });
  expect(send.mock.calls[0][1].headers["Idempotency-Key"]).toBe(send.mock.calls[3][1].headers["Idempotency-Key"]);
});

it("does not mark a delivery when the email API key is missing", async () => {
  vi.stubEnv("AUTH_RESEND_KEY", "");
  findMany.mockResolvedValue([plan2027]);
  const send = vi.fn();
  vi.stubGlobal("fetch", send);
  expect(await runMonthlyTransferEmails(1, 2027)).toEqual({ sent: 0, skipped: 0, errors: 1 });
  expect(send).not.toHaveBeenCalled();
  expect(createMany).not.toHaveBeenCalled();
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
