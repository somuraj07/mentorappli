import { logger } from "@/core/logger";
import type { Mailer } from "../application/ports";

/**
 * Development mailer: logs instead of sending. Swap for a provider-backed
 * implementation (Resend, SES, Postmark) in src/server/container.ts.
 */
export class ConsoleMailer implements Mailer {
  async send(message: { to: string; subject: string; text: string }) {
    // The body (which can hold a reset link) is printed only outside production.
    const prod = process.env.NODE_ENV === "production";
    const body = prod ? undefined : message.text;
    // Logs aren't the place for personal data: mask the address in production.
    const to = prod ? message.to.replace(/^(.).*(@.*)$/, "$1***$2") : message.to;
    logger.info("mail (not sent — console mailer)", { to, subject: message.subject, body });
  }
}
