import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { type CatalogueLot, fetchCatalogue } from "./lots";

type State =
  { status: "loading" } | { status: "error" } | { status: "ready"; lots: CatalogueLot[] };

/**
 * The lots catalogue, loaded when the tab opens and reloaded each time you
 * come back to it (bags left change as other roasters reserve).
 */
export function useCatalogue() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(0);

  const load = useCallback(async (mode: "initial" | "refresh" | "quiet") => {
    const request = ++latest.current;
    if (mode === "initial") setState({ status: "loading" });
    if (mode === "refresh") setRefreshing(true);
    try {
      const lots = await fetchCatalogue();
      if (request === latest.current) setState({ status: "ready", lots });
    } catch {
      // Keep showing lots we already have after a failed quiet reload.
      if (request === latest.current) {
        setState((current) =>
          mode === "quiet" && current.status === "ready" ? current : { status: "error" },
        );
      }
    } finally {
      if (mode === "refresh") setRefreshing(false);
    }
  }, []);

  const hasLoaded = useRef(false);
  useFocusEffect(
    useCallback(() => {
      void load(hasLoaded.current ? "quiet" : "initial");
      hasLoaded.current = true;
    }, [load]),
  );

  return {
    state,
    refreshing,
    refresh: () => load("refresh"),
    retry: () => load("initial"),
  };
}
