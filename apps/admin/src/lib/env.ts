// Environment settings. Values come from apps/admin/.env.local
// (copy .env.example for local development).

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing ${name}. Copy apps/admin/.env.example to apps/admin/.env.local.`);
  }
  return value;
}

// NEXT_PUBLIC_ values must be read with their full name so Next.js can
// inline them into browser code.
export const supabaseUrl = () =>
  required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);

export const supabasePublishableKey = () =>
  required(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
