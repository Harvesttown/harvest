import * as z from "zod";

// Building blocks for parsing HTML form values. Forms send every field as a
// string, and an empty input sends "". These turn "" into "not provided" and
// numbers/dates into the right types.

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

/** Required text, trimmed. */
export const text = (label: string, max = 200) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, { error: `${label} is required` })
    .max(max, { error: `${label} must be ${max} characters or fewer` });

/** Optional text: "" becomes null. */
export const optionalText = (label: string, max = 1000) =>
  z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .max(max, { error: `${label} must be ${max} characters or fewer` })
      .nullish()
      .transform((value) => value ?? null),
  );

/** Required number. */
export const number = (label: string) =>
  z.preprocess(
    emptyToUndefined,
    z.coerce.number({ error: `${label} must be a number` }).refine(Number.isFinite, {
      error: `${label} must be a number`,
    }),
  );

/** Optional number: "" becomes null. */
export const optionalNumber = (label: string) =>
  z.preprocess(
    emptyToUndefined,
    z.coerce
      .number({ error: `${label} must be a number` })
      .nullish()
      .transform((value) => value ?? null),
  );

/** Required date as YYYY-MM-DD (what <input type="date"> sends). */
export const date = (label: string) =>
  z.preprocess(
    emptyToUndefined,
    z.iso.date({
      error: (issue) =>
        issue.input === undefined ? `${label} is required` : `${label} must be a date`,
    }),
  );

/** Optional date: "" becomes null. */
export const optionalDate = (label: string) =>
  z.preprocess(
    emptyToUndefined,
    z.iso
      .date({ error: `${label} must be a date` })
      .nullish()
      .transform((value) => value ?? null),
  );

/** Required id (uuid). */
export const id = (label: string) => z.uuid({ error: `Choose a ${label.toLowerCase()}` });

/** Optional id: "" becomes null. */
export const optionalId = (label: string) =>
  z.preprocess(
    emptyToUndefined,
    z
      .uuid({ error: `Choose a valid ${label.toLowerCase()}` })
      .nullish()
      .transform((value) => value ?? null),
  );

/** Checkbox: present ("on") means true, missing means false. */
export const checkbox = () =>
  z.preprocess((value) => value === "on" || value === "true" || value === true, z.boolean());

/** Email address, trimmed and lower-cased. */
export const email = () =>
  z.preprocess(
    (value) => (typeof value === "string" ? value.trim().toLowerCase() : value),
    z.email({ error: "Enter a valid email address" }),
  );

/** Turns FormData into a plain object for parsing. */
export function formToObject(formData: FormData): Record<string, FormDataEntryValue> {
  return Object.fromEntries(formData.entries());
}

/** Field name → first error message, for showing next to form inputs. */
export type FieldErrors = Partial<Record<string, string>>;

export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return errors;
}
