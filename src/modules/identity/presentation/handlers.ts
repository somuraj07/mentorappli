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
import { Role, ROLE_LABEL } from "../domain/role";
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

function revalidateStaff() {
  revalidatePath("/admin/team");
  revalidatePath("/admin/users");
  revalidatePath("/admin/activity");
}

/** Super admin issues login credentials for a new staff member. */
export const createStaffAccount = defineAction(
  {
    access: Role.SUPER_ADMIN,
    input: z.object({
      name: requiredText("Name", 80),
      email: z.email("Enter a valid email"),
      phone: optionalText(20),
      password,
      role: z.enum([Role.ADMIN, Role.SUPER_ADMIN]),
    }),
  },
  async (input, { actor }) => {
    const { identity, audit } = container();
    const user = await identity.createStaff.execute({ ...input, actorId: actor.id, timezone: actor.timezone });
    await audit.record({
      actorId: actor.id,
      action: "user.staff_created",
      entityType: "user",
      entityId: user.id,
      summary: `Created ${ROLE_LABEL[user.role].toLowerCase()} login for ${user.name} (${user.email})`,
    });
    revalidateStaff();
    return { data: { id: user.id, email: user.email }, message: `Login created for ${user.name}` };
  },
);

export const changeUserRole = defineAction(
  {
    access: Role.SUPER_ADMIN,
    input: z.object({ userId: z.string().min(1), role: z.enum([Role.USER, Role.ADMIN, Role.SUPER_ADMIN]) }),
  },
  async ({ userId, role }, { actor }) => {
    const user = await container().identity.changeRole.execute({ actorId: actor.id, userId, role });
    await container().audit.record({
      actorId: actor.id,
      action: "user.role_changed",
      entityType: "user",
      entityId: userId,
      summary: `Changed ${user.name}'s role to ${ROLE_LABEL[role]}`,
    });
    revalidateStaff();
    return { data: undefined, message: `${user.name} is now ${ROLE_LABEL[role].toLowerCase()}` };
  },
);

export const setUserActive = defineAction(
  {
    access: Role.SUPER_ADMIN,
    input: z.object({ userId: z.string().min(1), isActive: z.preprocess((v) => v === true || v === "true", z.boolean()) }),
  },
  async ({ userId, isActive }, { actor }) => {
    const user = await container().identity.setActive.execute({ actorId: actor.id, userId, isActive });
    // A suspended mentor's profile comes off the listing; they re-activate it after reinstatement.
    if (!isActive && user.role === Role.MENTOR) {
      await container().consultants.repo.hideByUserId(user.id);
      revalidatePath("/consultants", "layout");
      revalidatePath("/admin/consultants", "layout");
    }
    await container().audit.record({
      actorId: actor.id,
      action: isActive ? "user.reactivated" : "user.suspended",
      entityType: "user",
      entityId: userId,
      summary: `${isActive ? "Reactivated" : "Suspended"} ${user.name} (${ROLE_LABEL[user.role].toLowerCase()})`,
    });
    revalidateStaff();
    return { data: undefined, message: isActive ? `${user.name} can sign in again` : `${user.name} is suspended and signed out` };
  },
);

export const resetUserPassword = defineAction(
  {
    access: Role.SUPER_ADMIN,
    input: z.object({ userId: z.string().min(1), password }),
  },
  async ({ userId, password: next }, { actor }) => {
    const user = await container().identity.resetPassword.execute({ userId, password: next });
    await container().audit.record({
      actorId: actor.id,
      action: "user.password_reset",
      entityType: "user",
      entityId: userId,
      summary: `Reset the password for ${user.name}`,
    });
    revalidateStaff();
    return { data: undefined, message: `New password set for ${user.name}. Share it with them privately.` };
  },
);

/** Super admin issues sign-in credentials for a mentor profile. */
export const issueMentorLogin = defineAction(
  {
    access: Role.SUPER_ADMIN,
    input: z.object({
      consultantId: z.string().min(1).max(64),
      email: z.email("Enter a valid email"),
      phone: optionalText(20),
      password,
    }),
  },
  async (input, { actor }) => {
    const { identity, audit } = container();
    const user = await identity.issueMentorLogin.execute({ ...input, actorId: actor.id });
    await container().consultants.catalog.invalidateAll();
    await audit.record({
      actorId: actor.id,
      action: "user.mentor_login_issued",
      entityType: "consultant",
      entityId: input.consultantId,
      summary: `Issued a mentor login for ${user.name} (${user.email}). Profile hidden until they activate it.`,
    });
    revalidateStaff();
    revalidatePath("/admin/consultants", "layout");
    revalidatePath("/consultants", "layout");
    return { data: { id: user.id, email: user.email }, message: `Login created for ${user.name}` };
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

export async function signOutToLogin() {
  await signOut({ redirectTo: "/login" });
}
