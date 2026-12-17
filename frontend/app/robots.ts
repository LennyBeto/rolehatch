// frontend/app/robots.ts
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private, signed-in or transactional pages: nothing here should rank
      disallow: [
        "/dashboard",
        "/post-job",
        "/applicant",
        "/applicant-profile",
        "/my-applications",
        "/wallet",
        "/promote",
        "/auth",
        "/candidates/",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}