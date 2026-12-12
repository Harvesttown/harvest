"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/action-state";

// Form controls. Inputs are uncontrolled: after a failed save the action
// sends back what was typed (state.values), which becomes the default value.

const inputClasses =
  "w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-mint focus:outline-none";

interface FieldProps {
  name: string;
  label: string;
  state: ActionState;
  hint?: string;
  className?: string;
}

function value(state: ActionState, name: string, fallback?: string | number | null) {
  return (
    state.values?.[name] ?? (fallback === null || fallback === undefined ? "" : String(fallback))
  );
}

function Field({
  name,
  label,
  state,
  hint,
  className = "",
  children,
}: FieldProps & { children: ReactNode }) {
  const error = state.errors?.[name];
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-danger" role="alert">
          {error}
        </span>
      ) : (
        hint && <span className="mt-1 block text-xs text-muted">{hint}</span>
      )}
    </label>
  );
}

export function TextField({
  defaultValue,
  type = "text",
  placeholder,
  required,
  autoComplete,
  ...field
}: FieldProps & {
  defaultValue?: string | number | null;
  type?: "text" | "email" | "password" | "number" | "date" | "month";
  placeholder?: string;
  required?: boolean;
  autoComplete?: string;
}) {
  return (
    <Field {...field}>
      <input
        name={field.name}
        type={type}
        step={type === "number" ? "any" : undefined}
        defaultValue={value(field.state, field.name, defaultValue)}
        placeholder={placeholder}
        required={required}
        autoComplete={autoComplete}
        aria-invalid={Boolean(field.state.errors?.[field.name])}
        className={inputClasses}
      />
    </Field>
  );
}

export function TextArea({
  defaultValue,
  placeholder,
  ...field
}: FieldProps & { defaultValue?: string | null; placeholder?: string }) {
  return (
    <Field {...field}>
      <textarea
        name={field.name}
        rows={3}
        defaultValue={value(field.state, field.name, defaultValue)}
        placeholder={placeholder}
        className={inputClasses}
      />
    </Field>
  );
}

export function SelectField({
  options,
  defaultValue,
  placeholder,
  ...field
}: FieldProps & {
  options: { value: string; label: string }[];
  defaultValue?: string | null;
  placeholder?: string;
}) {
  return (
    <Field {...field}>
      <select
        name={field.name}
        defaultValue={value(field.state, field.name, defaultValue)}
        className={inputClasses}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function CheckboxField({
  name,
  label,
  state,
  defaultChecked,
  hint,
}: FieldProps & { defaultChecked?: boolean }) {
  const checked = state.values ? state.values[name] === "on" : Boolean(defaultChecked);
  const error = state.errors?.[name];
  return (
    <div>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          name={name}
          defaultChecked={checked}
          className="h-4 w-4 accent-[var(--color-mint)]"
        />
        {label}
      </label>
      {error ? (
        <span className="mt-1 block text-xs text-danger" role="alert">
          {error}
        </span>
      ) : (
        hint && <span className="mt-1 block text-xs text-muted">{hint}</span>
      )}
    </div>
  );
}

export function SubmitButton({
  children,
  pendingLabel = "Saving…",
  variant = "primary",
}: {
  children: ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "secondary" | "danger";
}) {
  const { pending } = useFormStatus();
  const styles = {
    primary: "bg-mint text-mint-ink hover:brightness-110",
    secondary: "border border-line text-ink hover:bg-surface-2",
    danger: "border border-danger/50 text-danger hover:bg-danger-bg",
  }[variant];
  return (
    <button
      type="submit"
      disabled={pending}
      className={`inline-flex items-center whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-60 ${styles}`}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

/** The whole-form message: green after success, red after failure. */
export function FormMessage({ state }: { state: ActionState }) {
  if (!state.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={`rounded-xl px-3 py-2 text-sm ${state.ok ? "bg-leaf-bg text-leaf" : "bg-danger-bg text-danger"}`}
    >
      {state.message}
    </p>
  );
}
