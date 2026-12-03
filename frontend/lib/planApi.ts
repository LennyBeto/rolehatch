import { authedFetch } from "@/lib/api";
export { uploadCompanyLogo } from "@/lib/companyLogo";

export type PlanStatus = {
  company_page: {
    about: string | null;
    website: string | null;
    logo_url: string | null;
    domain: string | null;
    slug: string | null;
  } | null;
};

export function saveCompanyPage(about: string, website: string) {
  return authedFetch("/api/companies/me/profile", {
    method: "PATCH",
    body: JSON.stringify({ about, website_url: website }),
  });
}
