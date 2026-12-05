import Image from "next/image";
import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";
import { FadeIn } from "@/components/FadeIn";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { BorderBeam } from "@/components/magicui/border-beam";
import { signInDestinationSchema } from "@/lib/validation";
import { z } from "zod";

export default async function SignInPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const destination = signInDestinationSchema.parse(params.destination);
  const invalidEmail = z.literal("InvalidEmail").safeParse(params.error).success;
  return (
    <SiteShell compact>
      <div className="flex items-center justify-center px-4 py-12">
        <FadeIn className="w-full max-w-md">
          <Card className="relative overflow-hidden bg-card/90 backdrop-blur-sm shadow-lg">
            <BorderBeam duration={12} />
            <CardHeader className="text-center relative z-10">
              <div className="flex justify-center mb-2">
                <Image
                  src="/Monzo-Emblem-Light.png"
                  alt="Monzo"
                  width={48}
                  height={48}
                />
              </div>
              <CardTitle><h1>Sign in or create an account</h1></CardTitle>
              <CardDescription>
                We’ll email you a sign-in link. Opening it creates your account on your first visit.
              </CardDescription>
            </CardHeader>
            <CardContent className="relative z-10">
              <form
                action="/api/auth/signin-email"
                method="POST"
                className="space-y-4"
              >
                <input type="hidden" name="destination" value={destination} />
                <label className="block">
                  <span className="text-sm font-medium">Email</span>
                  <Input
                    type="email"
                    name="email"
                    required
                    autoComplete="email"
                    maxLength={254}
                    aria-invalid={invalidEmail || undefined}
                    aria-describedby={invalidEmail ? "invalid-email" : undefined}
                    placeholder="you@example.com"
                    className="mt-1"
                  />
                </label>
                {invalidEmail && <p id="invalid-email" role="alert" className="text-sm text-destructive">Enter a valid email address.</p>}
                <Button type="submit" className="w-full">
                  Email me a sign-in link
                </Button>
              </form>
              <p className="mt-4 text-center text-sm text-muted-foreground">
                <Link href="/" className="text-primary hover:underline">
                  ← Back to calculator
                </Link>
              </p>
            </CardContent>
          </Card>
        </FadeIn>
      </div>
    </SiteShell>
  );
}
