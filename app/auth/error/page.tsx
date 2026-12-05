import Image from "next/image";
import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";
import { FadeIn } from "@/components/FadeIn";
import { Button } from "@/components/ui/button";
import { z } from "zod";

const ERROR_COPY: Record<string, string> = {
  Verification:
    "The sign-in link may have expired or already been used. Please request a new one.",
  EmailSignin:
    "We couldn’t send the sign-in email. Check your email address and try again.",
  EmailSignInError:
    "We couldn’t send the sign-in email. Check your email address and try again.",
  Configuration:
    "Sign-in is temporarily unavailable. Please try again in a moment.",
  AdapterError:
    "Sign-in is temporarily unavailable. Please try again in a moment.",
  AccessDenied: "Sign-in was denied for this account.",
  OAuthSignin: "Could not start sign-in. Please try again.",
  OAuthCallback: "Sign-in callback failed. Please try again.",
  Callback: "Sign-in callback failed. Please try again.",
  Default: "We couldn't sign you in. Please try again.",
};

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const error = z.enum(Object.keys(ERROR_COPY)).catch("Default").parse(params.error);
  const message = ERROR_COPY[error];

  return (
    <SiteShell compact>
      <div className="flex items-center justify-center px-4 py-16">
        <FadeIn className="text-center space-y-6 max-w-md">
          <Image
            src="/Monzo-Emblem-Light.png"
            alt="Monzo"
            width={48}
            height={48}
            className="mx-auto"
          />
          <h1 className="text-2xl font-bold tracking-tight">
            Something went wrong
          </h1>
          <p className="text-muted-foreground">{message}</p>
          {error !== "Default" && (
            <p className="text-xs text-muted-foreground font-mono">
              Error code: {error}
            </p>
          )}
          <div className="flex gap-2 justify-center">
            <Button asChild variant="outline">
              <Link href="/auth/signin">Try again</Link>
            </Button>
            <Button asChild>
              <Link href="/">Back to calculator</Link>
            </Button>
          </div>
        </FadeIn>
      </div>
    </SiteShell>
  );
}
