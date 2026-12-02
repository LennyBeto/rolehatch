// frontend/components/JobList.tsx — wrap the results in a gated overlay when signed out
"use client";
import { Box, Heading, Text, Stack, Center, HStack, Button } from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toaster } from "@/components/ui/toaster";
import { useAuth } from "@/lib/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import JobCard from "./JobCard";
import PaginationControls from "./PaginationControls";
import JobListSkeleton from "./JobListSkeleton";
import SignInModal from "./SignInModal";
import DatePostedFilter from "./DatePostedFilter";
import { apiUrl } from "@/lib/apiUrl";

type Job = Parameters<typeof JobCard>[0]["job"];
type SearchResponse = { jobs: Job[]; total: number; page: number; page_size: number; total_pages: number };

const SIGNED_OUT_PREVIEW_COUNT = 3;
const SALARY_SLIDER_MAX = 300; // must match FilterSidebar; at the ceiling there is no upper bound

export default function JobList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const signedIn = Boolean(user); // stable primitive: avoids refetching when the session object is re-emitted
  const [data, setData] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [matchSort, setMatchSort] = useState(false);

  const currentPage = Number(searchParams.get("page") ?? 1);

  useEffect(() => {
    let cancelled = false; // ignore responses from superseded requests
    setLoading(true);
    setError(false);

    const params = new URLSearchParams();
    const title = searchParams.get("title");
    const remoteType = searchParams.get("remote_type");
    const salaryMin = searchParams.get("salary_min");
    const salaryMax = searchParams.get("salary_max");
    const hideUnlisted = searchParams.get("hide_unlisted");
    const location = searchParams.get("location");
    // Sidebar sets "languages" (comma-separated); fall back to the legacy "language" param
    const languages = searchParams.get("languages") ?? searchParams.get("language");
    const quickFilter = searchParams.get("quick_filter");
    const datePosted = searchParams.get("date_posted");
    // Region / visa checkboxes in FilterSidebar (URL value "1" -> API boolean)
    const openToAfrica = searchParams.get("open_to_africa");
    const visaSponsorship = searchParams.get("visa_sponsorship");

    if (title) params.set("title", title);
    if (remoteType) params.set("remote_type", remoteType);
    if (salaryMin && Number(salaryMin) > 0) params.set("salary_min", salaryMin);
    // At the slider ceiling there is no upper bound ("$300k+")
    if (salaryMax && Number(salaryMax) < SALARY_SLIDER_MAX) params.set("salary_max", salaryMax);
    if (hideUnlisted === "1") params.set("include_unlisted", "false");
    if (location) params.set("location", location);
    if (languages) params.set("languages", languages);
    if (quickFilter) params.set("quick_filter", quickFilter);
    if (datePosted) params.set("date_posted", datePosted);
    if (openToAfrica === "1") params.set("open_to_africa", "true");
    if (visaSponsorship === "1") params.set("visa_sponsorship", "true");
    params.set("page", String(currentPage));
    if (matchSort && signedIn) params.set("sort_by_match", "true");

    const run = async () => {
      const headers: Record<string, string> = {};
      if (matchSort && signedIn) {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) headers.Authorization = `Bearer ${session.access_token}`;
      }
      const res = await fetch(apiUrl(`/api/jobs/search?${params.toString()}`), { headers });
      if (!res.ok) throw new Error("Failed to load jobs");
      return (await res.json()) as SearchResponse;
    };

    run()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch(() => {
        if (cancelled) return;
        setData(null);
        setError(true);
        toaster.create({ title: "Couldn't load jobs", type: "error" });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [searchParams, currentPage, matchSort, signedIn]);

  const goToPage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(page));
    router.push(`/?${params.toString()}#listings`);
  };

  // One toolbar row: Date posted first, Sort by Best Match beside it.
  // Rendered in every state (loading / error / empty) so the filter never disappears.
  const toolbar = (
    <HStack gap={3} flexWrap="wrap">
      <DatePostedFilter />
      {user && (
        <Button
          size="sm"
          variant={matchSort ? "solid" : "outline"}
          colorPalette="brand"
          onClick={() => setMatchSort((prev) => !prev)}
        >
          {matchSort ? "Sorted by Best Match" : "Sort by Best Match"}
        </Button>
      )}
    </HStack>
  );

  if (loading) {
    return (
      <Stack gap={6}>
        {toolbar}
        <JobListSkeleton />
      </Stack>
    );
  }
  if (error) {
    return (
      <Stack gap={6}>
        {toolbar}
        <Center py={20}><Text color="gray.500">Couldn&apos;t load jobs. Please try again.</Text></Center>
      </Stack>
    );
  }
  if (!data || data.jobs.length === 0) {
    return (
      <Stack gap={6}>
        {toolbar}
        <Center py={20}><Text color="gray.500">No jobs match your filters.</Text></Center>
      </Stack>
    );
  }

  const featured = data.jobs.filter((j) => j.is_featured);
  const regular = data.jobs.filter((j) => !j.is_featured);
  const visibleJobs = user ? data.jobs : data.jobs.slice(0, SIGNED_OUT_PREVIEW_COUNT);

  return (
    <Stack gap={6}>
      {toolbar}

      {user && !matchSort && featured.length > 0 && (
        <Box>
          <Heading size="sm" color="gray.500" mb={3} textTransform="uppercase" letterSpacing="wide">
            Featured Roles
          </Heading>
          <Stack gap={4}>
            {featured.map((job) => <JobCard key={job.id} job={job} />)}
          </Stack>
        </Box>
      )}

      <Box>
        {user && !matchSort && featured.length > 0 && (
          <Heading size="sm" color="gray.500" mb={3} textTransform="uppercase" letterSpacing="wide">
            All Jobs
          </Heading>
        )}
        <Stack gap={4}>
          {(user ? (matchSort ? data.jobs : regular) : visibleJobs).map((job) => <JobCard key={job.id} job={job} />)}
        </Stack>
      </Box>

      {!user && data.jobs.length > SIGNED_OUT_PREVIEW_COUNT && (
        <Box
          textAlign="center"
          py={8}
          bg="surface"
          borderWidth="1px"
          borderStyle="dashed"
          borderColor="line"
          borderRadius="lg"
        >
          <Text color="text" fontWeight="600" mb={1}>
            {data.total - SIGNED_OUT_PREVIEW_COUNT}+ more jobs waiting
          </Text>
          <Text color="gray.600" fontSize="sm" mb={4}>
            Sign in free to see every listing and apply directly.
          </Text>
          <Box
            as="button"
            onClick={() => setModalOpen(true)}
            bg="brand.500"
            color="white"
            px={6}
            py={2}
            borderRadius="full"
            fontSize="sm"
            fontWeight="600"
            cursor="pointer"
          >
            Sign In Free
          </Box>
        </Box>
      )}

      {user && !matchSort && (
        <PaginationControls
          currentPage={data.page}
          totalPages={data.total_pages}
          onPageChange={goToPage}
        />
      )}

      <SignInModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </Stack>
  );
}