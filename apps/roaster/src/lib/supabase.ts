import "react-native-url-polyfill/auto";
import type { Database } from "@harvesttown/db";
import { createClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";
import { secureStorage } from "./secure-storage";

// Values come from apps/roaster/.env.local (copy .env.example). They must be
// read with their full names so Expo can build them into the app.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  throw new Error(
    "Missing Supabase settings. Copy apps/roaster/.env.example to apps/roaster/.env.local.",
  );
}

/** The app's one Supabase client, acting as the logged-in roaster. */
export const supabase = createClient<Database>(url, key, {
  auth: {
    storage: secureStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Keep the session fresh only while the app is open on screen.
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
