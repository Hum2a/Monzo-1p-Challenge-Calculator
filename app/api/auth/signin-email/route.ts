/**
 * POST /api/auth/signin-email
 * Accepts email and triggers magic link via Auth.js Resend provider.
 * Uses a Route Handler instead of Server Actions for Cloudflare Workers compatibility.
 */
import { signIn } from "@/auth";
import { signInDestinationSchema, signInEmailSchema } from "@/lib/validation";
import { AuthError } from "next-auth";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const seeOther = (path: string) => NextResponse.redirect(new URL(path, req.url), 303);
  const formData = await req.formData().catch(() => null);
  const email = signInEmailSchema.safeParse(formData?.get("email"));
  const destination = signInDestinationSchema.parse(formData?.get("destination"));

  if (!email.success) {
    const params = new URLSearchParams({ error: "InvalidEmail", destination });
    return seeOther(`/auth/signin?${params}`);
  }

  try {
    if (!process.env.AUTH_RESEND_KEY) {
      console.error("[signin-email] AUTH_RESEND_KEY is missing");
      return seeOther("/auth/error?error=Configuration");
    }

    const result = await signIn("resend", {
      email: email.data,
      redirectTo: destination,
      redirect: false,
    });

    const location =
      typeof result === "string" ? result : "/auth/verify";
    const errorCode = errorCodeFromAuthUrl(location);
    if (errorCode) {
      console.error("[signin-email] Auth returned error:", errorCode);
      return seeOther(`/auth/error?error=${encodeURIComponent(errorCode)}`);
    }

    return seeOther(`/auth/verify?${new URLSearchParams({ destination })}`);
  } catch (error) {
    if (error instanceof AuthError) {
      console.error(
        "[signin-email] AuthError:",
        error.type,
        error.cause ?? error.message
      );
      return seeOther(`/auth/error?error=${encodeURIComponent(publicAuthError(error.type))}`);
    }
    // Rethrow redirects (Next.js / Auth.js redirect() throws)
    throw error;
  }
}

function errorCodeFromAuthUrl(location: string): string | null {
  try {
    const url = new URL(location, "https://monzo-1p-challenge-calculator.online");
    const error = url.searchParams.get("error");
    if (!error) return null;
    return publicAuthError(error);
  } catch {
    return null;
  }
}

/** Auth.js maps many server errors to "Configuration"; email-send failures are EmailSignin. */
function publicAuthError(type: string): string {
  if (
    type === "EmailSignInError" ||
    type === "EmailSignin" ||
    type === "EmailSend"
  ) {
    return "EmailSignin";
  }
  return type;
}
