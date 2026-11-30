import type { Metadata } from "next";
import { AuthFooterLink, AuthHeading } from "@/components/auth/auth-controls";
import { RegisterForm } from "@/components/auth/register-form";
import { googleSignInEnabled } from "@/modules/identity/presentation/auth";

export const metadata: Metadata = { title: "Create account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const { callbackUrl } = await searchParams;
  const signInHref = callbackUrl ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/login";

  return (
    <>
      <AuthHeading title="Talk to someone who's been there">
        Book a private chat or call with our mentor. You only pay for the sessions you book.
      </AuthHeading>

      <RegisterForm callbackUrl={callbackUrl} googleEnabled={googleSignInEnabled} />

      <AuthFooterLink prompt="Already have an account?" href={signInHref}>
        Sign in
      </AuthFooterLink>
    </>
  );
}
