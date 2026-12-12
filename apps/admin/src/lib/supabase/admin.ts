import "server-only";
import type { Database } from "@harvesttown/db";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "../env";

/**
 * Supabase client with the secret key: bypasses row level security and can
 * manage logins (invites). Use only after requireAdmin(), and only for what
 * the user's own client can't do.
 */
export function createAdminClient() {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("Missing SUPABASE_SECRET_KEY. Copy apps/admin/.env.example to .env.local.");
  }

  return createClient<Database>(supabaseUrl(), secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
