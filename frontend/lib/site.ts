const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

export const CANONICAL_SITE_URL = (rawSiteUrl || "https://www.perchrole.com").replace(/\/$/, "");
