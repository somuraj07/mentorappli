export interface NewNotification {
  userId: string;
  title: string;
  body: string;
  href?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  href: string | null;
  readAt: Date | null;
  createdAt: Date;
}

export interface NotificationRepository {
  createMany(items: NewNotification[]): Promise<void>;
  listForUser(userId: string, limit?: number): Promise<NotificationItem[]>;
  unreadCount(userId: string): Promise<number>;
  markRead(userId: string, ids?: string[]): Promise<void>;
}

export interface Mailer {
  send(message: { to: string; subject: string; text: string }): Promise<void>;
}

/** Read-only lookups the subscribers need to phrase messages. */
export interface Directory {
  user(id: string): Promise<{ id: string; name: string; email: string; timezone: string } | null>;
  consultantName(id: string): Promise<string | null>;
  adminRecipients(): Promise<{ id: string; email: string }[]>;
  superAdminRecipients(): Promise<{ id: string; email: string }[]>;
  /** The active mentor login running this profile, if any. */
  mentorRecipient(consultantId: string): Promise<{ id: string; email: string } | null>;
}
