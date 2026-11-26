import type { Metadata } from "next";
import { AuthFooterLink, AuthHeading, FormAlert } from "@/components/auth/auth-controls";
import { LoginForm } from "@/components/auth/login-form";
import { googleSignInEnabled } from "@/modules/identity/presentation/auth";

export const metadata: Metadata = { title: "Sign in" };

/** Auth.js sends OAuth failures back here as ?error=<code>. */
function oauthMessage(code: string | undefined) {
  if (!code) return null;
  if (code === "AccessDenied") {
    return "We couldn't sign you in with Google. Use a Google account with a verified email, or contact us if your account was suspended.";
  }
  return "Google sign-in didn't finish. Try again, or sign in with your email and password.";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const { callbackUrl, error } = await searchParams;
  const registerHref = callbackUrl ? `/register?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/register";
  const oauthError = oauthMessage(error);

  return (
    <>
      <AuthHeading title="Pick up your next session">
        Sign in to see confirmed times, meeting links and your chat rooms.
      </AuthHeading>

      {oauthError ? (
        <div className="mt-6">
          <FormAlert>{oauthError}</FormAlert>
        </div>
      ) : null}

      <LoginForm callbackUrl={callbackUrl} googleEnabled={googleSignInEnabled} />

      <AuthFooterLink prompt="New to Shaakyia?" href={registerHref}>
        Create an account
      </AuthFooterLink>
    </>
  );
}
