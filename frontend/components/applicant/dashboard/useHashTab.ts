// frontend/components/applicant/dashboard/useHashTab.ts
"use client";
import { useCallback, useEffect, useState } from "react";

/** Tab state mirrored to the URL hash (#profile). `resolveInitial` must be a stable (module-level) function. */
export function useHashTab<T extends string>(
  keys: readonly T[],
  fallback: T,
  resolveInitial?: () => T | null
) {
  const [active, setActive] = useState<T>(fallback);

  useEffect(() => {
    const readHash = () => {
      const hash = window.location.hash.replace(/^#/, "") as T;
      return keys.includes(hash) ? hash : null;
    };
    // setTimeout keeps the state update out of the effect body (same pattern as the rest of the codebase)
    const id = setTimeout(() => {
      const next = resolveInitial?.() ?? readHash();
      if (next) setActive(next);
    }, 0);
    const onHashChange = () => {
      const next = readHash();
      if (next) setActive(next);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => {
      clearTimeout(id);
      window.removeEventListener("hashchange", onHashChange);
    };
  }, [keys, resolveInitial]);

  const select = useCallback((key: T) => {
    setActive(key);
    window.history.replaceState(null, "", `#${key}`);
  }, []);

  return [active, select] as const;
}