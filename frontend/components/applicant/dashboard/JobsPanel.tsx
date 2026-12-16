// frontend/components/applicant/dashboard/JobsPanel.tsx
"use client";
import { LuBookmark, LuCheckCheck, LuEyeOff } from "react-icons/lu";
import JobEntryList, { HIDDEN_RETENTION_DAYS } from "./JobEntryList";
import SectionCard from "./SectionCard";
import { StatCard, StatGrid } from "./StatCard";
import { countByStatus, type EnrichedEntry, type JobStatus } from "./model";

const STATUSES: { key: JobStatus; label: string; title: string; description: string; icon: React.ReactNode }[] = [
  { key: "saved", label: "Saved", title: "Saved jobs", description: "Roles you want to come back to.", icon: <LuBookmark /> },
  { key: "applied", label: "Applied", title: "Applied jobs", description: "Roles you have applied to.", icon: <LuCheckCheck /> },
  {
    key: "hidden",
    label: "Hidden",
    title: "Hidden jobs",
    description: `Hidden roles are removed automatically after ${HIDDEN_RETENTION_DAYS} days.`,
    icon: <LuEyeOff />,
  },
];

type Props = {
  entries: EnrichedEntry[];
  fetching: boolean;
  status: JobStatus;
  onStatusSelect: (status: JobStatus) => void;
  onJobAction: (jobId: string, action: JobStatus) => void;
};

export default function JobsPanel({ entries, fetching, status, onStatusSelect, onJobAction }: Props) {
  const current = STATUSES.find((s) => s.key === status) ?? STATUSES[0];

  return (
    <>
      {/* The three stat cards double as the status filter */}
      <StatGrid columns={3}>
        {STATUSES.map((s) => (
          <StatCard
            key={s.key}
            icon={s.icon}
            label={s.label}
            value={fetching ? "–" : String(countByStatus(entries, s.key))}
            active={status === s.key}
            onClick={() => onStatusSelect(s.key)}
          />
        ))}
      </StatGrid>

      <SectionCard icon={current.icon} title={current.title} description={current.description}>
        <JobEntryList
          entries={entries.filter((e) => e.status === status)}
          status={status}
          fetching={fetching}
          onStatusChange={onJobAction}
        />
      </SectionCard>
    </>
  );
}