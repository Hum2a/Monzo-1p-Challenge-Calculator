import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "../../app/api/cron/monthly-transfer/route";
import { runMonthlyTransferEmails } from "./monthlyTransferEmail";

vi.mock("./monthlyTransferEmail", () => ({ runMonthlyTransferEmails: vi.fn() }));
const deliver = vi.mocked(runMonthlyTransferEmails);

function invoke(authorization?: string) {
  return POST(new Request("https://calculator.example/api/cron/monthly-transfer", {
    method: "POST",
    headers: authorization ? { authorization } : undefined,
  }));
}

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", "test-cron-key");
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2027-01-01T00:05:00Z"));
  deliver.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

it.each([undefined, "Basic test-cron-key", "Bearer wrong"])("rejects unauthorized requests (%s)", async (header) => {
  expect((await invoke(header)).status).toBe(401);
  expect(deliver).not.toHaveBeenCalled();
});

it("fails closed if the cron secret has not been configured", async () => {
  vi.stubEnv("CRON_SECRET", "");
  expect((await invoke()).status).toBe(503);
  expect(deliver).not.toHaveBeenCalled();
});

it.each([[0, 200], [1, 502]])("reports %i failed deliveries with HTTP %i", async (errors, status) => {
  deliver.mockResolvedValue({ sent: 1, skipped: 2, errors });
  const response = await invoke("Bearer test-cron-key");
  expect(deliver).toHaveBeenCalledWith(1, 2027);
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({ month: 1, year: 2027, sent: 1, skipped: 2, errors });
});

it("reports unexpected errors without returning their details", async () => {
  deliver.mockRejectedValue(new Error("database unavailable"));
  const response = await invoke("Bearer test-cron-key");
  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({ error: "Internal server error" });
});
