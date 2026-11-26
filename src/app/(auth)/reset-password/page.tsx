import type { Metadata } from "next";
import Link from "next/link";
import { authButton, AuthFooterLink, AuthHeading } from "@/components/auth/auth-controls";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { container } from "@/server/container";

export const dynamic = "force-dynamic";

// The token is in the URL: never send it onward in a Referer header, never index it.
export const metadata: Metadata = {
  title: "Choose a new password",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const value = typeof token === "string" ? token.slice(0, 200) : "";
  const usable = value ? await container().identity.resetPasswordWithToken.isUsable(value) : false;

  if (!usable) {
    return (
      <>
        <AuthHeading title="This link has expired">
          Reset links work once and last an hour. Ask for a new one and use the latest email we send.
        </AuthHeading>
        <Link href="/forgot-password" className={`${authButton.primary} mt-8`}>
          Send a new link
        </Link>
        <AuthFooterLink prompt="Remembered it?" href="/login">
          Back to sign in
        </AuthFooterLink>
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Choose a new password">You&apos;ll be signed in as soon as it&apos;s saved.</AuthHeading>
      <ResetPasswordForm token={value} />
    </>
  );
}
