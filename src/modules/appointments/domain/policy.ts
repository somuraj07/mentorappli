/** Business rules that product may tune. Kept in one place on purpose. */
export const BookingPolicy = {
  durations: [15, 30, 45, 60, 90] as const,
  slotStepMinutes: 30,
  /** Clients must request at least this far ahead. */
  minLeadMinutes: 120,
  /** And no further out than this. */
  horizonDays: 45,
  /** Clients may cancel a confirmed session up to this long before it starts. */
  clientCancelCutoffMinutes: 180,
  /** Standard requests: how many times a client may offer for the admin to pick from. */
  maxPreferredSlots: 3,
  /** An emergency start the admin picks may be this far in the past (form time is minute-precise). */
  emergencyStartGraceMinutes: 15,
  /** Prevents one client flooding the admin queue. */
  maxOpenRequestsPerClient: 5,
} as const;

export type SessionDuration = (typeof BookingPolicy.durations)[number];

export const isSessionDuration = (n: number): n is SessionDuration =>
  (BookingPolicy.durations as readonly number[]).includes(n);
