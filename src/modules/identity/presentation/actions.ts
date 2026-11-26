"use server";

// Thin, explicit server-action boundary. Validation, auth and error mapping
// live in ./handlers (built with defineAction); this file only exposes them.

import * as handlers from "./handlers";

type Input = FormData | Record<string, unknown>;

export async function login(input: Input): Promise<Awaited<ReturnType<typeof handlers.login>>> {
  return handlers.login(input);
}

export async function register(input: Input): Promise<Awaited<ReturnType<typeof handlers.register>>> {
  return handlers.register(input);
}

export async function requestPasswordReset(input: Input): Promise<Awaited<ReturnType<typeof handlers.requestPasswordReset>>> {
  return handlers.requestPasswordReset(input);
}

export async function resetPassword(input: Input): Promise<Awaited<ReturnType<typeof handlers.resetPassword>>> {
  return handlers.resetPassword(input);
}

export async function startGoogleSignIn(form: FormData) {
  await handlers.startGoogleSignIn(form);
}

export async function changeUserRole(input: Input): Promise<Awaited<ReturnType<typeof handlers.changeUserRole>>> {
  return handlers.changeUserRole(input);
}

export async function createStaffAccount(input: Input): Promise<Awaited<ReturnType<typeof handlers.createStaffAccount>>> {
  return handlers.createStaffAccount(input);
}

export async function setUserActive(input: Input): Promise<Awaited<ReturnType<typeof handlers.setUserActive>>> {
  return handlers.setUserActive(input);
}

export async function resetUserPassword(input: Input): Promise<Awaited<ReturnType<typeof handlers.resetUserPassword>>> {
  return handlers.resetUserPassword(input);
}

export async function issueMentorLogin(input: Input): Promise<Awaited<ReturnType<typeof handlers.issueMentorLogin>>> {
  return handlers.issueMentorLogin(input);
}

export async function deleteMyAccount(input: Input): Promise<Awaited<ReturnType<typeof handlers.deleteMyAccount>>> {
  return handlers.deleteMyAccount(input);
}

export async function logout() {
  await handlers.signOutToLogin();
}
