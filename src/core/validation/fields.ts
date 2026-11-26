import { z } from "zod";

/** HTML forms submit "" for empty inputs; treat that as absent. */
const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

export const requiredText = (label: string, max = 200) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

export const optionalText = (max = 2000) =>
  z.preprocess(emptyToUndefined, z.string().trim().max(max, `Must be at most ${max} characters`).optional());

export const id = z.string().min(1).max(64);

export const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");

export const isoInstant = z.iso.datetime({ offset: true, error: "Pick a valid time" }).transform((v) => new Date(v));

export const intFromForm = (label: string) =>
  z.coerce.number({ error: `${label} must be a number` }).int(`${label} must be a whole number`);

export const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

/** Comma or newline separated list → trimmed, de-duplicated array. */
export const tagList = (label: string, maxItems = 12) =>
  z.preprocess(
    (v) =>
      typeof v === "string"
        ? Array.from(new Set(v.split(/[,\n]/).map((s) => s.trim()).filter(Boolean)))
        : v,
    z.array(z.string().max(40)).min(1, `Add at least one ${label}`).max(maxItems),
  );
