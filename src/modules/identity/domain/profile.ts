/** Basic details a client can share so the mentor has context. All optional. */
export interface ClientProfile {
  name: string;
  phone: string | null;
  dateOfBirth: Date | null;
  gender: string | null;
  /** Sensitive personal data: shown only to the admin. */
  religion: string | null;
  profession: string | null;
  addressLine: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
}

export const GENDERS = ["Male", "Female", "Non-binary", "Prefer not to say"] as const;

export const RELIGIONS = [
  "Hindu",
  "Muslim",
  "Christian",
  "Sikh",
  "Buddhist",
  "Jain",
  "Parsi",
  "Jewish",
  "No religion",
  "Other",
  "Prefer not to say",
] as const;

/** Largest accepted profile photo, as a data URL. The browser resizes to ~30 KB first. */
export const AVATAR_MAX_CHARS = 300_000;
export const isAvatarDataUrl = (v: string) => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= AVATAR_MAX_CHARS;

/** Clients must be adults (the terms require 18+); 120 keeps typos out. */
export const MIN_AGE = 18;
export const MAX_AGE = 120;

/** Whole years between `dob` and `now`. */
export function ageFrom(dob: Date, now = new Date()): number {
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const beforeBirthday =
    now.getUTCMonth() < dob.getUTCMonth() || (now.getUTCMonth() === dob.getUTCMonth() && now.getUTCDate() < dob.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age;
}

const COUNTED: (keyof ClientProfile)[] = ["name", "phone", "dateOfBirth", "gender", "profession", "city", "state", "country"];

/** Share of the key fields filled in, 0–100. Religion and street address don't count: they're optional by design. */
export function profileCompletion(p: Partial<ClientProfile>): number {
  const filled = COUNTED.filter((k) => {
    const v = p[k];
    return v !== null && v !== undefined && String(v).trim() !== "";
  }).length;
  return Math.round((filled / COUNTED.length) * 100);
}

/** A user who hasn't filled in any profile details yet. */
export const NO_PROFILE = {
  avatarUrl: null,
  dateOfBirth: null,
  gender: null,
  religion: null,
  profession: null,
  addressLine: null,
  city: null,
  state: null,
  postalCode: null,
  country: null,
} as const;
