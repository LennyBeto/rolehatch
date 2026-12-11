// scripts/ui-sweep.mjs
// Usage (repo root):  node scripts/ui-sweep.mjs --dry    preview counts, writes nothing
//                     node scripts/ui-sweep.mjs          apply
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const DRY = process.argv.includes("--dry");

// Files flagged by your grep. PricingTiers.tsx and PlanComparison.tsx are edited by hand
// (below). Logo.tsx and lib/coverLetterTemplates.ts are intentionally left alone.
const FILES = [
  "frontend/app/applicant/cover-letter-templates/page.tsx",
  "frontend/app/applicant/cv-templates/page.tsx",
  "frontend/app/applicant/dashboard/page.tsx",
  "frontend/app/applicant/docs-payment/page.tsx",
  "frontend/app/applicant-profile/page.tsx",
  "frontend/app/blog/BlogIndexClient.tsx",
  "frontend/app/blog/[slug]/page.tsx",
  "frontend/app/candidates/page.tsx",
  "frontend/app/candidates/[id]/page.tsx",
  "frontend/app/company/page.tsx",
  "frontend/app/contact/page.tsx",
  "frontend/app/cookies/page.tsx",
  "frontend/app/dashboard/company/page.tsx",
  "frontend/app/dashboard/page.tsx",
  "frontend/app/faq/FaqClient.tsx",
  "frontend/app/jobs/[jobId]/page.tsx",
  "frontend/app/my-applications/page.tsx",
  "frontend/app/post-job/page.tsx",
  "frontend/app/pricing/page.tsx",
  "frontend/app/privacy/page.tsx",
  "frontend/app/promote/[jobId]/page.tsx",
  "frontend/app/terms/page.tsx",
  "frontend/app/wallet/page.tsx",
  "frontend/components/ApplicantProfileCard.tsx",
  "frontend/components/ApplicantSummaryCard.tsx",
  "frontend/components/ATSScanCard.tsx",
  "frontend/components/BlogVisual.tsx",
  "frontend/components/ChatWidget.tsx",
  "frontend/components/CompanyLogoUploader.tsx",
  "frontend/components/CompanyPageEditor.tsx",
  "frontend/components/CompanyProfileView.tsx",
  "frontend/components/cover-letter/CoverLetterBuilder.tsx",
  "frontend/components/cover-letter/CoverLetterTemplatePicker.tsx",
  "frontend/components/CoverLetterBuilderCard.tsx",
  "frontend/components/CVBuilderCard.tsx",
  "frontend/components/CVPreview.tsx",
  "frontend/components/CVTemplatePicker.tsx",
  "frontend/components/CVUploadSection.tsx",
  "frontend/components/MyApplicationsTable.tsx",
  "frontend/components/PaginationControls.tsx",
  "frontend/components/PlanSupportNote.tsx",
  "frontend/components/ProfileManagementCard.tsx",
  "frontend/components/SalaryInsightsWidget.tsx",
  "frontend/lib/useDocDownload.tsx",
];

// File-specific rules run first so the general rules don't see their targets.
const SPECIFIC = {
  // Inline style object (not a Chakra prop), so it needs a CSS variable
  "frontend/components/CVPreview.tsx": [
    [/border: "1px solid #E5E3DD"/g, 'border: "1px solid var(--chakra-colors-line)"'],
  ],
  // Inline style for links in chat bubbles
  "frontend/components/ChatWidget.tsx": [
    [/color: "#2F4F3F"/g, 'color: "var(--chakra-colors-brand-fg)"'],
  ],
  // brand.500 disappears on the dark surface; focusRing flips to sage
  "frontend/components/CVTemplatePicker.tsx": [
    [/"brand\.500" : "#E5E3DD"/g, '"brand.focusRing" : "line"'],
  ],
};

const GENERAL = [
  [/#E5E3DD/g, "{colors.line}"],
  [/borderColor="border"/g, 'borderColor="line"'],
  [/\s*_dark=\{\{\s*color:\s*"gray\.300"\s*\}\}/g, ""], // redundant once muted / text adapt
  [/bg="gray\.100"/g, 'bg="background"'],
  [/\bgray\.700\b/g, "text"],
  [/\bgray\.(?:400|500|600)\b/g, "muted"],
  [/\bfg\.muted\b/g, "muted"],
  [/\s+textTransform="uppercase"/g, ""], // sentence-case labels
  [/borderRadius="lg"/g, 'borderRadius="card"'],
];

let totalFiles = 0;
for (const file of FILES) {
  if (!existsSync(file)) {
    console.warn(`SKIP (not found): ${file}`);
    continue;
  }
  const before = readFileSync(file, "utf8");
  let after = before;
  let hits = 0;

  for (const [pattern, replacement] of [...(SPECIFIC[file] ?? []), ...GENERAL]) {
    after = after.replace(pattern, () => {
      hits += 1;
      return replacement;
    });
  }

  if (after !== before) {
    totalFiles += 1;
    console.log(`${DRY ? "WOULD CHANGE" : "changed"}  ${file}  (${hits} replacements)`);
    if (!DRY) writeFileSync(file, after, "utf8");
  }
}
console.log(`\n${DRY ? "Dry run: " : ""}${totalFiles} files ${DRY ? "would change" : "changed"}.`);