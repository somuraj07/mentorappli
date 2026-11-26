import { formatMoney } from "@/lib/format";
import type { Directory, Mailer, NotificationRepository } from "@/modules/notifications/application/ports";
import type { PaymentNotifier } from "../application/ports";

export class InAppPaymentNotifier implements PaymentNotifier {
  constructor(
    private readonly notifications: NotificationRepository,
    private readonly directory: Directory,
    private readonly mailer: Mailer,
  ) {}

  async paymentConfirmed(input: { userId: string; consultantName: string; appointmentId: string | null; amountMinor: number }) {
    const body = `We received ${formatMoney(input.amountMinor)}. Your request has gone to ${input.consultantName}; you'll hear back once it's confirmed.`;
    await this.notifications.createMany([
      { userId: input.userId, title: "Payment received", body, href: input.appointmentId ? `/appointments/${input.appointmentId}` : "/appointments" },
    ]);
    const user = await this.directory.user(input.userId);
    if (user) await this.mailer.send({ to: user.email, subject: "Payment received", text: `Hi ${user.name},\n\n${body}\n` });
  }

  async paymentRejected(input: { userId: string; paymentId: string; reason: string }) {
    await this.notifications.createMany([{ userId: input.userId, title: "Payment not accepted", body: input.reason, href: `/checkout/${input.paymentId}` }]);
  }

  async needsAttention(input: { title: string; body: string; paymentId: string }) {
    const admins = await this.directory.superAdminRecipients();
    await this.notifications.createMany(admins.map((a) => ({ userId: a.id, title: input.title, body: input.body, href: `/admin/payments?focus=${input.paymentId}` })));
    await Promise.all(admins.map((a) => this.mailer.send({ to: a.email, subject: input.title, text: input.body })));
  }
}
