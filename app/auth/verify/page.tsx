import Image from "next/image";
import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";
import { FadeIn } from "@/components/FadeIn";
import { Button } from "@/components/ui/button";
import { signInDestinationSchema } from "@/lib/validation";

export default async function VerifyPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const destination = signInDestinationSchema.parse((await searchParams).destination);
  return (
    <SiteShell compact>
      <div className="flex items-center justify-center px-4 py-16">
        <FadeIn className="text-center space-y-6 max-w-md">
          <Image
            src="/Monzo-Emblem-Light.png"
            alt="Monzo"
            width={56}
            height={56}
            className="mx-auto"
          />
          <h1 className="text-2xl font-bold tracking-tight">Check your email</h1>
          <p className="text-muted-foreground">
            Open the sign-in link in your inbox to continue. Check your spam folder if it hasn’t arrived.
          </p>
          <Button asChild>
            <Link href="/">Back to calculator</Link>
          </Button>
          <p className="text-sm">
            <Link className="text-primary underline" href={`/auth/signin?${new URLSearchParams({ destination })}`}>
              Use a different email or request a new link
            </Link>
          </p>
        </FadeIn>
      </div>
    </SiteShell>
  );
}
