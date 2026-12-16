// frontend/components/applicant/dashboard/model.ts
export type JobStatus = "saved" | "applied" | "hidden";

export type SavedJobEntry = {
  id: string;
  user_id: string;
  job_id: string;
  status: JobStatus;
  hidden_at?: string | null; // set by the backend when a job is hidden
  created_at: string;
};

export type JobDetail = {
  id: string;
  title: string;
  location: string | null;
  company_name: string | null;
  source_url: string;
  remote_type: string | null;
};

export type EnrichedEntry = SavedJobEntry & { job: JobDetail | null };

export const TAB_KEYS = ["overview", "profile", "cv-ats", "documents", "jobs"] as const;
export type DashboardTabKey = (typeof TAB_KEYS)[number];

export const countByStatus = (entries: EnrichedEntry[], status: JobStatus) =>
  entries.filter((e) => e.status === status).length;