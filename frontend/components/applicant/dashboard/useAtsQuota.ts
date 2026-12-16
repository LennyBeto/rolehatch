// frontend/components/applicant/dashboard/useAtsQuota.ts
"use client";
import { useCallback, useEffect, useState } from "react";
import { getAtsQuota, ATS_QUOTA_CHANGED_EVENT, type AtsQuota } from "@/lib/api";

/** Read-only view of the ATS quota for the stats strip. Refreshes when a scan is spent or bought. */
export function useAtsQuota(enabled: boolean) {
  const [quota, setQuota] = useState<AtsQuota | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await getAtsQuota();
      if (res.ok) setQuota(await res.json());
    } catch {
      /* stats are optional */
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const id = setTimeout(load, 0);
    window.addEventListener(ATS_QUOTA_CHANGED_EVENT, load);
    return () => {
      clearTimeout(id);
      window.removeEventListener(ATS_QUOTA_CHANGED_EVENT, load);
    };
  }, [enabled, load]);

  return quota;
}