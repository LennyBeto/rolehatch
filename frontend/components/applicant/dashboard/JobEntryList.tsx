// frontend/components/applicant/dashboard/JobEntryList.tsx
"use client";
import { Badge, Box, Button, Center, HStack, Spinner, Stack, Text } from "@chakra-ui/react";
import type { EnrichedEntry, JobStatus } from "./model";

// keep in sync with HIDDEN_RETENTION_DAYS in backend/app/services/hidden_jobs.py
export const HIDDEN_RETENTION_DAYS = 5;

// countdown shown on hidden jobs until they are auto-deleted
function hiddenRemovalNote(hiddenAt: string | null | undefined) {
  if (!hiddenAt) return null;
  const elapsedDays = (Date.now() - new Date(hiddenAt).getTime()) / 86_400_000;
  const daysLeft = Math.max(1, Math.ceil(HIDDEN_RETENTION_DAYS - elapsedDays));
  return `Removed automatically in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}`;
}

type Props = {
  entries: EnrichedEntry[];
  status: JobStatus;
  fetching: boolean;
  onStatusChange: (jobId: string, action: JobStatus) => void;
};

export default function JobEntryList({ entries, status, fetching, onStatusChange }: Props) {
  if (fetching) return <Center py={10}><Spinner color="brand.500" /></Center>;

  if (entries.length === 0) return <Text color="muted" fontSize="sm">Nothing here yet.</Text>;

  return (
    <Stack gap={3}>
      {entries.map((entry) => (
        <Box
          key={entry.id}
          p={4}
          bg="background"
          border="1px solid {colors.line}"
          borderRadius="card"
          transition="box-shadow 0.15s ease"
          _hover={{ boxShadow: "card" }}
          _motionReduce={{ transition: "none" }}
        >
          <HStack justify="space-between" align="flex-start" gap={3}>
            <Box minW={0}>
              <Text fontWeight="600">{entry.job?.title ?? "Job no longer available"}</Text>
              <Text fontSize="sm" color="muted">
                {entry.job?.company_name ?? "Unknown company"}
                {entry.job?.location ? ` · ${entry.job.location}` : ""}
              </Text>
              {entry.job?.remote_type && (
                <Badge colorPalette="brand" variant="subtle" mt={1} textTransform="capitalize">
                  {entry.job.remote_type}
                </Badge>
              )}
              {status === "hidden" && hiddenRemovalNote(entry.hidden_at) && (
                <Text fontSize="xs" color="muted" mt={1}>{hiddenRemovalNote(entry.hidden_at)}</Text>
              )}
            </Box>
            {entry.job?.source_url && (
              <Button
                size="sm"
                variant="outline"
                colorPalette="brand"
                flexShrink={0}
                onClick={() => window.open(entry.job!.source_url, "_blank", "noopener,noreferrer")}
              >
                View
              </Button>
            )}
          </HStack>

          <HStack mt={3} gap={2} flexWrap="wrap">
            {status !== "saved" && (
              <Button size="xs" variant="ghost" onClick={() => onStatusChange(entry.job_id, "saved")}>
                Move to Saved
              </Button>
            )}
            {status !== "applied" && (
              <Button size="xs" variant="ghost" onClick={() => onStatusChange(entry.job_id, "applied")}>
                Mark Applied
              </Button>
            )}
            {status !== "hidden" && (
              <Button size="xs" variant="ghost" onClick={() => onStatusChange(entry.job_id, "hidden")}>
                Hide
              </Button>
            )}
          </HStack>
        </Box>
      ))}
    </Stack>
  );
}