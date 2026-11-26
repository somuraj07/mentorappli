import { BUSINESS } from "@/config/business";
import type { Mailer } from "../application/ports";

/**
 * Adds the standard footer to every email: who sent it, why the person is
 * getting it, and how to stop. Shaakyia only sends service emails (bookings,
 * payments, sign-in), never marketing, so the "unsubscribe" is closing the
 * account; if marketing email is ever added it needs its own one-click
 * unsubscribe (and List-Unsubscribe headers) before the first send.
 */
export class FooterMailer implements Mailer {
  constructor(
    private readonly inner: Mailer,
    private readonly appUrl: string,
  ) {}

  send(message: { to: string; subject: string; text: string }) {
    const base = this.appUrl.replace(/\/+$/, "");
    const footer = [
      "",
      "—",
      `You're receiving this because you have an account on ${BUSINESS.brand}. These are service messages about your sessions and payments; we don't send marketing.`,
      `To stop all emails, delete your account: ${base}/settings`,
      `Questions: ${BUSINESS.supportEmail} · ${BUSINESS.legalName}, ${BUSINESS.address}`,
      `Privacy: ${base}/legal/privacy`,
    ].join("\n");
    return this.inner.send({ ...message, text: `${message.text.trimEnd()}\n${footer}\n` });
  }
}
