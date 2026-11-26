import type { Metadata } from "next";
import { AuthFooterLink } from "@/components/auth/auth-controls";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = { title: "Reset password" };

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;

  return (
    <>
      <ForgotPasswordForm initialEmail={typeof email === "string" ? email.slice(0, 254) : undefined} />
      <AuthFooterLink prompt="Remembered it?" href="/login">
        Back to sign in
      </AuthFooterLink>
    </>
  );
}
