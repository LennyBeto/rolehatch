// frontend/components/DesktopFilters.tsx
"use client";
import { Suspense, useSyncExternalStore } from "react";
import FilterSidebar from "./FilterSidebar";

// Chakra's md breakpoint: below it the sidebar is hidden and MobileFilters takes over.
const QUERY = "(min-width: 48rem)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

// Phones never build the hidden sidebar (checkboxes and slider), so they do less work on load.
export default function DesktopFilters() {
  const isDesktop = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );

  if (!isDesktop) return null;

  return (
    <Suspense fallback={null}>
      <FilterSidebar />
    </Suspense>
  );
}