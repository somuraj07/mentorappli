import "server-only";
import { db } from "@/core/db/prisma";
import { InProcessEventBus } from "@/core/events/event-bus";
import { OutboxDispatcher } from "@/core/events/outbox";

import { Authenticate } from "@/modules/identity/application/authenticate";
import { ResetPassword, SetUserActive } from "@/modules/identity/application/manage-clients";
import { RegisterUser } from "@/modules/identity/application/register-user";
import { RequestPasswordReset, ResetPasswordWithToken } from "@/modules/identity/application/password-reset";
import { SignInWithGoogle } from "@/modules/identity/application/sign-in-with-google";
import { MailerPasswordReset } from "@/modules/identity/infrastructure/mailer-password-reset";
import { PrismaPasswordResetTokens } from "@/modules/identity/infrastructure/prisma-password-reset-tokens";
import { env } from "@/core/config/env";
import { BcryptPasswordHasher } from "@/modules/identity/infrastructure/bcrypt-password-hasher";
import { DeleteOwnAccount } from "@/modules/identity/application/delete-account";
import {
  PrismaAccountDeletion,
  PrismaUserQueries,
  PrismaUserRepository,
} from "@/modules/identity/infrastructure/prisma-user.repository";

import { PrismaPlatformStats } from "@/modules/identity/infrastructure/platform-stats";
import { PrismaAuditLog } from "@/modules/audit/infrastructure/prisma-audit-log";

import { PostSystemMessage, SendChatMessage } from "@/modules/chat/application/send-message";
import { registerChatSubscribers } from "@/modules/chat/application/subscribers";
import { InProcessChatHub } from "@/modules/chat/infrastructure/chat-hub";
import { PrismaChatRepository } from "@/modules/chat/infrastructure/prisma-chat.repository";

import { SetPracticeAvailability, UpdatePractice } from "@/modules/consultants/application/manage-practice";
import { PrismaPracticeRepository } from "@/modules/consultants/infrastructure/prisma-practice.repository";

import { CheckAvailability, GetBookableSlots } from "@/modules/appointments/application/availability";
import {
  CancelAppointment,
  CompleteAppointment,
  DeclineAppointment,
} from "@/modules/appointments/application/close-appointment";
import { RequestAppointment } from "@/modules/appointments/application/request-appointment";
import { ScheduleAppointment } from "@/modules/appointments/application/schedule-appointment";
import { PrismaAppointmentQueries } from "@/modules/appointments/infrastructure/prisma-appointment.queries";
import { PrismaAppointmentRepository } from "@/modules/appointments/infrastructure/prisma-appointment.repository";

import { registerRefundSubscribers } from "@/modules/payments/application/refunds";
import { ReconcilePayments, SettlePayment, SubmitUtr } from "@/modules/payments/application/settle-payment";
import { StartCheckout } from "@/modules/payments/application/start-checkout";
import { InAppPaymentNotifier } from "@/modules/payments/infrastructure/payment-notifier";
import { PrismaPaymentQueries, PrismaPaymentRepository } from "@/modules/payments/infrastructure/prisma-payment.repository";
import { HttpUpiGateway } from "@/modules/payments/infrastructure/upi-gateway";

import { registerNotificationSubscribers } from "@/modules/notifications/application/subscribers";
import { ConsoleMailer } from "@/modules/notifications/infrastructure/console-mailer";
import { FooterMailer } from "@/modules/notifications/infrastructure/footer-mailer";
import {
  PrismaDirectory,
  PrismaNotificationRepository,
} from "@/modules/notifications/infrastructure/prisma-notification.repository";

/**
 * Composition root. The only file that knows concrete implementations;
 * everything else depends on ports. Replace an adapter here (a real mailer,
 * a queue-backed bus) and no use case changes.
 */
function build() {
  const prisma = db();
  const clock = { now: () => new Date() };
  const bus = new InProcessEventBus();
  const dispatcher = new OutboxDispatcher(prisma, bus);

  // Identity
  const users = new PrismaUserRepository(prisma);
  const hasher = new BcryptPasswordHasher();
  const resetTokens = new PrismaPasswordResetTokens(prisma);

  // The practice: the admin's prices, timezone and hours (one row)
  const practiceRepo = new PrismaPracticeRepository(prisma);

  // Appointments
  const appointmentRepo = new PrismaAppointmentRepository(prisma);
  const checkAvailability = new CheckAvailability(practiceRepo, appointmentRepo, clock);

  const requestAppointment = new RequestAppointment(appointmentRepo, practiceRepo, dispatcher, clock);

  // Notifications (event subscribers)
  const notificationRepo = new PrismaNotificationRepository(prisma);
  const mailer = new FooterMailer(new ConsoleMailer(), process.env.APP_URL ?? "http://localhost:3000");
  const directory = new PrismaDirectory(prisma);
  registerNotificationSubscribers(bus, { notifications: notificationRepo, mailer, directory });

  // Payments (UPI via a self-hosted codemode-upi-pay gateway)
  const paymentRepo = new PrismaPaymentRepository(prisma);
  const gateway = new HttpUpiGateway();
  const paymentNotifier = new InAppPaymentNotifier(notificationRepo, directory, mailer);
  const settlePayment = new SettlePayment(paymentRepo, gateway, requestAppointment, paymentNotifier, clock);
  registerRefundSubscribers(bus, { payments: paymentRepo, notifier: paymentNotifier });

  // Chat
  const chatRepo = new PrismaChatRepository(prisma);
  const chatHub = new InProcessChatHub();
  registerChatSubscribers(bus, new PostSystemMessage(chatRepo, chatHub));

  return {
    identity: {
      users,
      queries: new PrismaUserQueries(prisma),
      register: new RegisterUser(users, hasher, bus),
      authenticate: new Authenticate(users, hasher),
      setActive: new SetUserActive(users),
      resetPassword: new ResetPassword(users, hasher),
      deleteOwnAccount: new DeleteOwnAccount(users, new PrismaAccountDeletion(prisma)),
      signInWithGoogle: new SignInWithGoogle(users, bus),
      requestPasswordReset: new RequestPasswordReset(
        users,
        resetTokens,
        new MailerPasswordReset(mailer),
        clock,
        (token) => new URL(`/reset-password?token=${encodeURIComponent(token)}`, env().APP_URL).toString(),
      ),
      resetPasswordWithToken: new ResetPasswordWithToken(users, resetTokens, hasher, clock),
    },
    audit: new PrismaAuditLog(prisma),
    stats: new PrismaPlatformStats(prisma),
    chat: {
      repo: chatRepo,
      hub: chatHub,
      send: new SendChatMessage(chatRepo, chatHub, clock),
    },
    practice: {
      repo: practiceRepo,
      update: new UpdatePractice(practiceRepo),
      setAvailability: new SetPracticeAvailability(practiceRepo),
    },
    appointments: {
      queries: new PrismaAppointmentQueries(prisma),
      checkAvailability,
      bookableSlots: new GetBookableSlots(practiceRepo, appointmentRepo, clock),
      request: requestAppointment,
      schedule: new ScheduleAppointment(appointmentRepo, checkAvailability, dispatcher, clock),
      decline: new DeclineAppointment(appointmentRepo, dispatcher, clock),
      cancel: new CancelAppointment(appointmentRepo, dispatcher, clock),
      complete: new CompleteAppointment(appointmentRepo, dispatcher, clock),
    },
    notifications: {
      repo: notificationRepo,
    },
    payments: {
      repo: paymentRepo,
      notifier: paymentNotifier,
      queries: new PrismaPaymentQueries(prisma),
      startCheckout: new StartCheckout(requestAppointment, paymentRepo, gateway, clock),
      settle: settlePayment,
      reconcile: new ReconcilePayments(paymentRepo, settlePayment, clock),
      submitUtr: new SubmitUtr(paymentRepo, gateway, settlePayment),
    },
    outbox: dispatcher,
  };
}

export type Container = ReturnType<typeof build>;

let instance: Container | undefined;

export function container(): Container {
  instance ??= build();
  return instance;
}
