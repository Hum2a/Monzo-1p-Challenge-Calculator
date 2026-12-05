/**
 * Auth.js v5 configuration - Magic link (email) auth with Resend.
 * Uses Prisma adapter for session/token storage in Neon PostgreSQL.
 */

import NextAuth from "next-auth";
import Resend from "next-auth/providers/resend";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/lib/db";
import { sendMagicLinkEmail } from "@/lib/magicLinkEmail";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { signInEmailSchema } from "@/lib/validation";

type SignInLimit = { limit(input: { key: string }): Promise<{ success: boolean }> };

async function allowMagicLink(address: string, request: Request) {
  const { env } = await getCloudflareContext({ async: true }).catch(() => ({ env: {} }));
  const { SIGN_IN_IP_LIMIT: ipLimit, SIGN_IN_EMAIL_LIMIT: emailLimit } = env as {
    SIGN_IN_IP_LIMIT?: SignInLimit;
    SIGN_IN_EMAIL_LIMIT?: SignInLimit;
  };
  if (!ipLimit || !emailLimit) return;
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  const results = await Promise.all([ipLimit.limit({ key: ip }), emailLimit.limit({ key: address })]);
  if (results.some(({ success }) => !success)) throw new Error("Sign-in email rate limit exceeded");
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  providers: [
    Resend({
      from:
        process.env.AUTH_RESEND_FROM ??
        "1p Challenge <noreply@monzo-1p-challenge-calculator.online>",
      apiKey: process.env.AUTH_RESEND_KEY,
      sendVerificationRequest: async ({ identifier, url, provider, request }) => {
        const address = signInEmailSchema.parse(identifier);
        await allowMagicLink(address, request);
        const apiKey = provider.apiKey;
        const from = provider.from;
        if (!apiKey || !from) {
          throw new Error("Resend is not configured");
        }
        await sendMagicLinkEmail({ to: address, url, from, apiKey });
      },
    }),
  ],
  pages: {
    signIn: "/auth/signin",
    verifyRequest: "/auth/verify",
    error: "/auth/error",
  },
  session: {
    strategy: "database",
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // 24 hours
  },
  trustHost: true,
  debug: process.env.NODE_ENV === "development",
});
