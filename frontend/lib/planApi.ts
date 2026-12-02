// frontend/lib/planApi.ts
import { authedFetch } from "./api";

export type PlanStatus = {
  plan: string | null;
  plan_name: string | null;
  period_end: string | null;
  featured: { used: number; limit: number };
  refreshes: { used: number; limit: number };
  analytics_days: number;
  priority_support: boolean;
  support_reply_business_days: number | null;
  account_contact_email: string | null;
  perks: {
    partner_strip: boolean;
    company_page: boolean;
    newsletter: boolean;
    dedicated_contact: boolean;
  };
  company_page: {
    domain: string | null;
    slug: string;
    about: string;
    website: string;
    logo_url: string | null;
  } | null;
};

export const getPlanStatus = () => authedFetch("/api/employer/plan");
export const startPlanCheckout = (plan: string) =>
  authedFetch(`/api/employer/plan/checkout/${plan}`, { method: "POST" });
export const featureWithPlan = (jobId: string) =>
  authedFetch(`/api/employer/plan/feature/${jobId}`, { method: "POST" });
export const refreshWithPlan = (jobId: string) =>
  authedFetch(`/api/employer/plan/refresh/${jobId}`, { method: "POST" });
export const saveCompanyPage = (about: string, website: string) =>
  authedFetch("/api/employer/plan/company-page", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ about: about || null, website: website || null }),
  });
export const uploadCompanyLogo = (file: File) => {
  const form = new FormData();
  form.append("file", file);
  return authedFetch("/api/employer/plan/company-logo", {
    method: "POST",
    body: form,
  });
};