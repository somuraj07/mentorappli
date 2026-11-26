import type { PasswordResetMailer } from "../application/ports";

/** Structural match for the notifications Mailer port; identity doesn't import that module. */
interface TextMailer {
  send(message: { to: string; subject: string; text: string }): Promise<void>;
}

export class MailerPasswordReset implements PasswordResetMailer {
  constructor(private readonly mailer: TextMailer) {}

  async sendResetLink({ to, name, link, expiresInMinutes }: { to: string; name: string; link: string; expiresInMinutes: number }) {
    await this.mailer.send({
      to,
      subject: "Reset your Shaakyia password",
      text: [
        `Hi ${name},`,
        "",
        "Someone asked to reset the password for your Shaakyia account. If it was you, open this link to choose a new one:",
        "",
        link,
        "",
        `The link works once and expires in ${expiresInMinutes} minutes.`,
        "If you didn't ask for this, ignore this email. Your password stays the same.",
      ].join("\n"),
    });
  }
}
