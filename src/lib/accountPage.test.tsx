import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import AccountPage from "../../app/account/page";

const { auth, findMany } = vi.hoisted(() => ({ auth: vi.fn(), findMany: vi.fn() }));
vi.mock("@/auth", () => ({ auth }));
vi.mock("@/lib/db", () => ({ db: { savedState: { findMany } } }));
vi.mock("@/components/SiteShell", () => ({ SiteShell: ({ children }: { children: ReactNode }) => <>{children}</> }));

beforeEach(() => {
  auth.mockReset();
  findMany.mockReset();
});

it("redirects guests to sign in before looking up plans", async () => {
  auth.mockResolvedValue(null);
  await expect(AccountPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("NEXT_REDIRECT");
  expect(findMany).not.toHaveBeenCalled();
});

it("calculates from a plan scoped to the signed-in account", async () => {
  auth.mockResolvedValue({ user: { id: "user-a" } });
  findMany.mockResolvedValue([
    { id: "my-plan", name: "Default", state: { challengeStart: "2027-01-15", basePence: 2 } },
  ]);
  const page = await AccountPage({ searchParams: Promise.resolve({ month: "2027-02" }) });
  expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "user-a" } }));
  expect(renderToStaticMarkup(page)).toContain("£17.64");
});

it("does not fall back to a different plan for an unknown plan ID", async () => {
  auth.mockResolvedValue({ user: { id: "user-a" } });
  findMany.mockResolvedValue([
    { id: "my-plan", name: "Default", state: { challengeStart: "2027-01-15", basePence: 2 } },
  ]);
  const page = await AccountPage({ searchParams: Promise.resolve({ month: "2027-02", plan: "other-plan" }) });
  expect(renderToStaticMarkup(page)).toContain("Choose one of your saved plans");
  expect(renderToStaticMarkup(page)).not.toContain("£17.64");
});
