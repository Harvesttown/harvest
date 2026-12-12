import type { Session } from "@supabase/supabase-js";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { supabase } from "./supabase";

/** The roaster business the logged-in person belongs to. */
export interface Roaster {
  id: string;
  businessName: string;
  /** How long a new hold lasts: the business's own setting, or the default. */
  holdHours: number;
}

const FALLBACK_HOLD_HOURS = 48;

interface AuthState {
  /** True until the saved session (if any) has been checked. */
  isLoading: boolean;
  session: Session | null;
  /** Set only when the login belongs to a roaster business. */
  roaster: Roaster | null;
  /** Returns an error message, or null when logged in. */
  signIn(email: string, password: string): Promise<string | null>;
  signOut(): Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export const NOT_A_ROASTER =
  "This login isn't linked to a roaster business. Admins use the Harvesttown admin website.";

/** Which roaster business this login belongs to, or null if none. */
async function loadRoaster(): Promise<Roaster | null> {
  const { data: roasterId } = await supabase.rpc("current_roaster_id");
  if (!roasterId) return null;
  const [{ data }, { data: settings }] = await Promise.all([
    supabase
      .from("roasters")
      .select("id, business_name, hold_hours")
      .eq("id", roasterId)
      .maybeSingle(),
    supabase.from("app_settings").select("default_hold_hours").maybeSingle(),
  ]);
  if (!data) return null;
  return {
    id: data.id,
    businessName: data.business_name,
    holdHours: data.hold_hours ?? settings?.default_hold_hours ?? FALLBACK_HOLD_HOURS,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [roaster, setRoaster] = useState<Roaster | null>(null);

  // Restore a saved session on start, then follow logins, logouts and refreshes.
  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      const found = data.session ? await loadRoaster() : null;
      if (data.session && !found) await supabase.auth.signOut();
      if (!active) return;
      setSession(found ? data.session : null);
      setRoaster(found);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      if (event === "SIGNED_OUT") setRoaster(null);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      return error.code === "invalid_credentials"
        ? "Wrong email or password."
        : "Couldn't log in. Check your connection and try again.";
    }
    const found = await loadRoaster();
    if (!found) {
      await supabase.auth.signOut();
      return NOT_A_ROASTER;
    }
    setRoaster(found);
    return null;
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setRoaster(null);
  }, []);

  const value = useMemo(
    () => ({ isLoading, session, roaster, signIn, signOut }),
    [isLoading, session, roaster, signIn, signOut],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth must be used inside <AuthProvider>");
  return auth;
}
