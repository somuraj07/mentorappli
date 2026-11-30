import "server-only";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { AuthError } from "next-auth";
import { z } from "zod";
import { defineAction } from "@/core/http/action";
import { UnauthenticatedError } from "@/core/errors/app-error";
import { isValidTimeZone } from "@/core/time/zoned";
import { optionalText, requiredText } from "@/core/validation/fields";
import { BUSINESS } from "@/config/business";
import { container } from "@/server/container";
import { PASSWORD_MIN_LENGTH } from "../domain/user";
import { ageFrom, GENDERS, isAvatarDataUrl, MAX_AGE, MIN_AGE, RELIGIONS } from "../domain/profile";
import { Role } from "../domain/role";
import { googleSignInEnabled, signIn, signOut, SIGNUP_TZ_COOKIE } from "./auth";
import { safeCallbackUrl } from "./routing-policy";

const MISMATCH = "That email and password don't match.";
const MISMATCH_WITH_GOOGLE = `${MISMATCH} If you signed up with Google, use Continue with Google instead.`;

async function signInOrExplain(email: string, password: string, redirectTo: string, failure = MISMATCH) {
  try {
    await signIn("credentials", { email, password, redirectTo });
  } catch (error) {
    if (error instanceof AuthError) throw new UnauthenticatedError(failure);
    throw error; // NEXT_REDIRECT on success
  }
}

export const login = defineAction(
  {
    access: "public",
    input: z.object({
      email: z.email("Enter a valid email"),
      password: z.string().min(1, "Enter your password"),
      callbackUrl: z.string().optional(),
    }),
  },
  // Admins land on /dashboard and middleware forwards them to /admin.
  async ({ email, password, callbackUrl }) =>
    signInOrExplain(
      email,
      password,
      safeCallbackUrl(callbackUrl) ?? "/dashboard",
      googleSignInEnabled ? MISMATCH_WITH_GOOGLE : MISMATCH,
    ),
);

/** Starts the Google OAuth redirect. Used as a plain <form action>. */
export async function startGoogleSignIn(form: FormData) {
  if (!googleSignInEnabled) return;
  const tz = form.get("timezone");
  if (typeof tz === "string" && isValidTimeZone(tz)) {
    (await cookies()).set(SIGNUP_TZ_COOKIE, tz, { httpOnly: true, sameSite: "lax", maxAge: 600, path: "/" });
  }
  await signIn("google", { redirectTo: safeCallbackUrl(form.get("callbackUrl")) ?? "/dashboard" });
}

/** Always answers the same way, whether or not the email has an account. */
export const requestPasswordReset = defineAction(
  { access: "public", input: z.object({ email: z.email("Enter a valid email") }) },
  async ({ email }) => {
    await container().identity.requestPasswordReset.execute(email);
  },
);

export const resetPassword = defineAction(
  {
    access: "public",
    input: z.object({
      token: z.string().min(1).max(200),
      password: z.string().min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`).max(128),
    }),
  },
  async ({ token, password: next }) => {
    const { email } = await container().identity.resetPasswordWithToken.execute(token, next);
    await signInOrExplain(email, next, "/dashboard");
  },
);

export const register = defineAction(
  {
    access: "public",
    input: z.object({
      name: requiredText("Name", 80),
      email: z.email("Enter a valid email"),
      phone: optionalText(20),
      password: z.string().min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`).max(128),
      timezone: z
        .string()
        .refine(isValidTimeZone)
        .catch("Asia/Kolkata"),
      callbackUrl: z.string().optional(),
      // Unticked checkboxes aren't submitted: absence means no consent.
      acceptTerms: z.literal("on", { error: "Confirm you're 18 or older and agree to the terms" }),
    }),
  },
  async ({ callbackUrl, acceptTerms: _consented, ...input }) => {
    await container().identity.register.execute({ ...input, acceptedTermsVersion: BUSINESS.policyVersion });
    await signInOrExplain(input.email, input.password, safeCallbackUrl(callbackUrl) ?? "/dashboard");
  },
);


const password = z.string().min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`).max(128);

function revalidateClients() {
  revalidatePath("/admin/users");
  revalidatePath("/admin/activity");
}

export const setUserActive = defineAction(
  {
    access: Role.ADMIN,
    input: z.object({ userId: z.string().min(1), isActive: z.preprocess((v) => v === true || v === "true", z.boolean()) }),
  },
  async ({ userId, isActive }, { actor }) => {
    const user = await container().identity.setActive.execute({ actorId: actor.id, userId, isActive });
    await container().audit.record({
      actorId: actor.id,
      action: isActive ? "user.reactivated" : "user.suspended",
      entityType: "user",
      entityId: userId,
      summary: `${isActive ? "Reactivated" : "Suspended"} client ${user.name}`,
    });
    revalidateClients();
    return { data: undefined, message: isActive ? `${user.name} can sign in again` : `${user.name} is suspended and signed out` };
  },
);

export const resetUserPassword = defineAction(
  {
    access: Role.ADMIN,
    input: z.object({ userId: z.string().min(1), password }),
  },
  async ({ userId, password: next }, { actor }) => {
    const user = await container().identity.resetPassword.execute({ actorId: actor.id, userId, password: next });
    await container().audit.record({
      actorId: actor.id,
      action: "user.password_reset",
      entityType: "user",
      entityId: userId,
      summary: `Reset the password for ${user.name}`,
    });
    revalidateClients();
    return { data: undefined, message: `New password set for ${user.name}. Share it with them privately.` };
  },
);

/** A client deletes their own account. Typed confirmation guards against a slip. */
export const deleteMyAccount = defineAction(
  {
    access: Role.USER,
    input: z.object({ confirm: z.string().trim().refine((v) => v.toUpperCase() === "DELETE", "Type DELETE to confirm") }),
  },
  async (_input, { actor }) => {
    await container().identity.deleteOwnAccount.execute({ userId: actor.id, now: new Date() });
    await container().audit.record({
      actorId: actor.id,
      action: "user.self_deleted",
      entityType: "user",
      entityId: actor.id,
      summary: "A client deleted their account (personal data erased)",
    });
    await signOut({ redirectTo: "/?account=deleted" });
  },
);

const blankToNull = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters`)
    .optional()
    .transform((v) => (v ? v : null));

/** A client edits their own profile. Every field but the name is optional. */
export const updateMyProfile = defineAction(
  {
    access: Role.USER,
    input: z.object({
      name: requiredText("Name", 80),
      phone: blankToNull(20).refine((v) => v === null || /^\+?[0-9 ()-]{7,20}$/.test(v), "Enter a valid phone number"),
      dateOfBirth: z
        .string()
        .optional()
        .transform((v, ctx) => {
          if (!v) return null;
          if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) {
            ctx.addIssue({ code: "custom", message: "Pick a date" });
            return z.NEVER;
          }
          const d = new Date(`${v}T00:00:00Z`);
          const age = ageFrom(d);
          if (Number.isNaN(d.getTime()) || age < MIN_AGE || age > MAX_AGE) {
            ctx.addIssue({ code: "custom", message: `You must be ${MIN_AGE} or older` });
            return z.NEVER;
          }
          return d;
        }),
      gender: blankToNull(40).refine((v) => v === null || (GENDERS as readonly string[]).includes(v), "Pick an option"),
      religion: blankToNull(40).refine((v) => v === null || (RELIGIONS as readonly string[]).includes(v), "Pick an option"),
      profession: blankToNull(80),
      addressLine: blankToNull(200),
      city: blankToNull(80),
      state: blankToNull(80),
      postalCode: blankToNull(12).refine((v) => v === null || /^[A-Za-z0-9 -]{3,12}$/.test(v), "Enter a valid PIN / postal code"),
      country: blankToNull(80),
    }),
  },
  async (input, { actor }) => {
    await container().identity.users.updateProfile(actor.id, input);
    revalidatePath("/profile");
    revalidatePath("/settings");
    revalidatePath("/", "layout");
    return { data: undefined, message: "Profile saved" };
  },
);

/** Sets (or, with an empty value, removes) the client's profile photo. */
export const updateMyAvatar = defineAction(
  {
    access: Role.USER,
    input: z.object({
      avatar: z.string().refine((v) => v === "" || isAvatarDataUrl(v), "Use a JPG, PNG or WebP image"),
    }),
  },
  async ({ avatar }, { actor }) => {
    await container().identity.users.setAvatar(actor.id, avatar || null);
    revalidatePath("/", "layout");
    return { data: undefined, message: avatar ? "Photo updated" : "Photo removed" };
  },
);

export async function signOutToLogin() {
  await signOut({ redirectTo: "/login" });
}
