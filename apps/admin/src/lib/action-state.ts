import { type FieldErrors, fieldErrors } from "@harvesttown/validation";

/** What a form's server action returns to the form. */
export interface ActionState {
  /** Set after a successful action that stays on the page. */
  ok?: boolean;
  /** A message for the whole form (success or failure). */
  message?: string;
  /** Field name → error shown under that field. */
  errors?: FieldErrors;
  /** What was submitted, so the form keeps the user's input after an error. */
  values?: Record<string, string>;
}

export const initialActionState: ActionState = {};

const SECRET_FIELDS = new Set(["password", "confirm"]);

function submittedValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    // Never send passwords back to the browser.
    if (typeof value === "string" && !key.startsWith("$ACTION") && !SECRET_FIELDS.has(key)) {
      values[key] = value;
    }
  }
  return values;
}

export function invalid(error: Parameters<typeof fieldErrors>[0], formData: FormData): ActionState {
  return { errors: fieldErrors(error), values: submittedValues(formData) };
}

export function failed(message: string, formData?: FormData): ActionState {
  return { message, values: formData ? submittedValues(formData) : undefined };
}

export function succeeded(message: string): ActionState {
  return { ok: true, message };
}
