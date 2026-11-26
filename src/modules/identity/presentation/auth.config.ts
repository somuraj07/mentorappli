import type { NextAuthConfig } from "next-auth";
import { NextResponse } from "next/server";
import { isRole } from "../domain/role";
import { decideRoute } from "./routing-policy";

/**
 * Edge-safe half of the Auth.js config: no database, no bcrypt. Middleware
 * imports only this; src/modules/identity/presentation/auth.ts adds the
 * Credentials provider on top for the Node runtime.
 */
export const authConfig = {
  // OAuth failures (e.g. a refused Google sign-in) come back to /login?error=…
  pages: { signIn: "/login", error: "/login" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  trustHost: true,
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id!;
        token.role = user.role;
        token.timezone = user.timezone;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id;
      session.user.role = token.role;
      session.user.timezone = token.timezone;
      return session;
    },
    authorized({ auth, request }) {
      const role = isRole(auth?.user?.role) ? auth.user.role : null;
      const decision = decideRoute(request.nextUrl.pathname, role);

      if (decision.type === "allow") return true;
      if (decision.type === "login") return false; // Auth.js redirects to pages.signIn with callbackUrl
      return NextResponse.redirect(new URL(decision.to, request.nextUrl));
    },
  },
} satisfies NextAuthConfig;
