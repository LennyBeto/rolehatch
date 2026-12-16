// frontend/components/applicant/dashboard/OverviewPanel.tsx
"use client";
import { Badge, Box, Button, HStack, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import Link from "next/link";
import { LuBookmark, LuCheckCheck, LuEyeOff, LuFileCheck, LuFileText, LuHistory } from "react-icons/lu";
import ActionCard, { PillButton } from "@/components/applicant/ActionCard";
import CVBuilderCard from "@/components/CVBuilderCard";
import CoverLetterBuilderCard from "@/components/CoverLetterBuilderCard";
import SectionCard from "./SectionCard";
import { StatCard, StatGrid } from "./StatCard";
import { countByStatus, type DashboardTabKey, type EnrichedEntry, type JobStatus } from "./model";

type Props = {
  entries: EnrichedEntry[];
  fetching: boolean;
  cvFilename: string | null;
  onOpenTab: (key: DashboardTabKey) => void;
  onOpenJobs: (status: JobStatus) => void;
};

export default function OverviewPanel({ entries, fetching, cvFilename, onOpenTab, onOpenJobs }: Props) {
  const count = (status: JobStatus) => (fetching ? "–" : String(countByStatus(entries, status)));

  const recent = entries
    .filter((e) => e.status !== "hidden")
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 5);

  return (
    <>
      <StatGrid>
        <StatCard icon={<LuBookmark />} label="Saved" value={count("saved")} onClick={() => onOpenJobs("saved")} />
        <StatCard icon={<LuCheckCheck />} label="Applied" value={count("applied")} onClick={() => onOpenJobs("applied")} />
        <StatCard icon={<LuEyeOff />} label="Hidden" value={count("hidden")} onClick={() => onOpenJobs("hidden")} />
        <StatCard
          icon={<LuFileText />}
          label="CV"
          value={cvFilename ? "On file" : "Not added"}
          onClick={() => onOpenTab("cv-ats")}
        />
      </StatGrid>

      {/* Three equal cards, like the reference */}
      <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={6}>
        <ActionCard
          tone="deep"
          icon={<LuFileCheck />}
          title="CV & ATS screening"
          description="Upload your CV, run an ATS scan and unlock job match scoring on every listing."
          meta={
            <Text fontSize="sm" fontWeight="600" color="brand.fg">
              {cvFilename ? "CV on file" : "No CV uploaded yet"}
            </Text>
          }
        >
          <PillButton onClick={() => onOpenTab("cv-ats")}>Screen my CV</PillButton>
        </ActionCard>
        <CVBuilderCard />
        <CoverLetterBuilderCard />
      </SimpleGrid>

      <SectionCard
        icon={<LuHistory />}
        title="Recent activity"
        description="Your latest saved and applied roles."
        action={
          <Button size="sm" variant="ghost" colorPalette="brand" borderRadius="full" onClick={() => onOpenJobs("saved")}>
            View all
          </Button>
        }
      >
        {fetching ? (
          <Text color="muted" fontSize="sm">Loading…</Text>
        ) : recent.length === 0 ? (
          <Stack align="flex-start" gap={3}>
            <Text color="muted" fontSize="sm">Nothing here yet. Save a role and it will show up here.</Text>
            <Button asChild size="sm" variant="outline" colorPalette="brand" borderRadius="full" px={5}>
              <Link href="/#listings">Browse jobs</Link>
            </Button>
          </Stack>
        ) : (
          <Stack gap={0}>
            {recent.map((entry, i) => (
              <HStack
                key={entry.id}
                justify="space-between"
                align="flex-start"
                gap={3}
                py={3}
                borderTop={i > 0 ? "1px solid {colors.line}" : "none"}
              >
                <Box minW={0}>
                  <Text fontWeight="600" lineClamp={1}>{entry.job?.title ?? "Job no longer available"}</Text>
                  <Text fontSize="sm" color="muted" lineClamp={1}>
                    {entry.job?.company_name ?? "Unknown company"}
                    {entry.job?.location ? ` · ${entry.job.location}` : ""}
                  </Text>
                </Box>
                <Badge
                  colorPalette="brand"
                  variant={entry.status === "applied" ? "outline" : "subtle"}
                  textTransform="capitalize"
                  flexShrink={0}
                >
                  {entry.status}
                </Badge>
              </HStack>
            ))}
          </Stack>
        )}
      </SectionCard>
    </>
  );
}