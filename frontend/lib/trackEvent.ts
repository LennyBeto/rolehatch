// frontend/lib/trackEvent.ts
import { apiUrl } from "./apiUrl";

type ListingEvent = "view" | "apply_click";

export function trackListingEvent(jobId: string, type: ListingEvent) {
  try {
    if (type === "view") {
      const key = `perchrole:viewed:${jobId}`;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    }
    fetch(apiUrl(`/api/analytics/jobs/${jobId}/event`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* tracking must never block the UI */
  }
}