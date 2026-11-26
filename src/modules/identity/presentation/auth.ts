import "server-only";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { cookies } from "next/headers";
import { z } from "zod";
import { isValidTimeZone } from "@/core/time/zoned";
import { BUSINESS } from "@/config/business";
import { container } from "@/server/container";
import { normaliseEmail } from "../domain/user";
import { authConfig } from "./auth.config";

const credentials = z.object({
  email: z.email(),
  password: z.string().min(1),
});

/** Google sign-in is offered only when its OAuth client is configured. */
export const googleSignInEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

/** Carries the browser's timezone across the Google redirect, for accounts created there. */
export const SIGNUP_TZ_COOKIE = "shaakyia_signup_tz";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = credentials.safeParse(raw);
        if (!parsed.success) return null;

        const user = await container().identity.authenticate.execute(parsed.data.email, parsed.data.password);
        if (!user) return null;

        return { id: user.id, name: user.name, email: user.email, role: user.role, timezone: user.timezone };
      },
    }),
    // Reads AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET.
    ...(googleSignInEnabled ? [Google] : []),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true;

      const jar = await cookies();
      const tz = jar.get(SIGNUP_TZ_COOKIE)?.value;
      jar.delete(SIGNUP_TZ_COOKIE);

      const user = await container().identity.signInWithGoogle.execute({
        email: typeof profile?.email === "string" ? profile.email : "",
        emailVerified: profile?.email_verified === true,
        name: typeof profile?.name === "string" ? profile.name : "",
        timezone: tz && isValidTimeZone(tz) ? tz : "Asia/Kolkata",
        acceptedTermsVersion: BUSINESS.policyVersion,
      });
      // false → Auth.js redirects to pages.error (/login) with ?error=AccessDenied
      return user !== null;
    },
    async jwt(params) {
      // A Google sign-in carries Google's identity; swap in our own user record.
      if (params.account?.provider === "google") {
        const { token } = params;
        const user = token.email ? await container().identity.users.findByEmail(normaliseEmail(token.email)) : null;
        if (user) {
          token.id = user.id;
          token.role = user.role;
          token.timezone = user.timezone;
          token.name = user.name;
        }
        return token;
      }
      return authConfig.callbacks.jwt(params);
    },
  },
});
