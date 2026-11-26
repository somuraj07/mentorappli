import NextAuth from "next-auth";
import { authConfig } from "@/modules/identity/presentation/auth.config";

// Routing only (who gets sent where). Authorisation is re-checked on the
// server in every layout and action — see modules/identity/presentation/guards.ts.
export default NextAuth(authConfig).auth;

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.[\\w]+$).*)"],
};
