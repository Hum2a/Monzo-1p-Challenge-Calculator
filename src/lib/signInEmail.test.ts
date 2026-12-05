import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signIn } from "@/auth";
import { POST } from "../../app/api/auth/signin-email/route";

vi.mock("@/auth", () => ({ signIn: vi.fn() }));
vi.mock("next-auth", () => ({ AuthError: class extends Error {} }));

const origin = "https://calculator.example";

function submit(fields: Record<string, string>) {
  return POST(new NextRequest(`${origin}/api/auth/signin-email`, {
    method: "POST",
    body: new URLSearchParams(fields),
  }));
}

describe("email sign-in", () => {
  beforeEach(() => {
    vi.stubEnv("AUTH_RESEND_KEY", "test-provider-key");
    vi.mocked(signIn).mockReset();
  });

  afterEach(() => vi.unstubAllEnvs());

  it("uses a GET redirect for the confirmation page and keeps the account destination", async () => {
    vi.mocked(signIn).mockResolvedValue(`${origin}/auth/verify`);
    const res = await submit({ email: "  Test@Example.com  ", destination: "/account" });
    expect(signIn).toHaveBeenCalledWith("resend", {
      email: "test@example.com", redirect: false, redirectTo: "/account",
    });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(`${origin}/auth/verify?destination=%2Faccount`);
  });

  it("returns invalid email to the form without calling the provider", async () => {
    const res = await submit({ email: "test@", destination: "/account" });
    expect(signIn).not.toHaveBeenCalled();
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(`${origin}/auth/signin?error=InvalidEmail&destination=%2Faccount`);
  });

  it("uses a GET redirect on provider failure and rejects external destinations", async () => {
    vi.mocked(signIn).mockResolvedValue(`${origin}/auth/error?error=EmailSignin`);
    const res = await submit({ email: "test@example.com", destination: "https://elsewhere.example" });
    expect(signIn).toHaveBeenCalledWith("resend", expect.objectContaining({ redirectTo: "/" }));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(`${origin}/auth/error?error=EmailSignin`);
  });
});
