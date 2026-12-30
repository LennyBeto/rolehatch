// frontend/components/JobList.tsx — wrap the results in a gated overlay when signed out
"use client";
import { Box, Heading, Text, Stack, Center, Flex, HStack, Button } from "@chakra-ui/react";
import { LuChevronLeft, LuChevronRight, LuSearch } from "react-icons/lu";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toaster } from "@/components/ui/toaster";
import { useAuth } from "@/lib/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import JobCard from "./JobCard";
import PaginationControls from "./PaginationControls";
import JobListSkeleton from "./JobListSkeleton";
import SignInModal from "./SignInModal";
import DatePostedFilter from "./DatePostedFilter";
import JobTagFilters from "./JobTagFilters";
import { apiUrl } from "@/lib/apiUrl";

type Job = Parameters<typeof JobCard>[0]["job"];
export type SearchResponse = { jobs: Job[]; total: number; page: number; page_size: number; total_pages: number };

type JobListProps = {
  initialData?: SearchResponse | null;
  initialKey?: string;
};

const SIGNED_OUT_PREVIEW_COUNT = 3;
const SALARY_SLIDER_MAX = 300; // must match FilterSidebar; at the ceiling there is no upper bound

export default function JobList({ initialData = null, initialKey = "" }: JobListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const signedIn = Boolean(user); // stable primitive: avoids refetching when the session object is re-emitted
  const [data, setData] = useState<SearchResponse | null>(initialData);
  const [loading, setLoading] = useState(initialData ? false : true);
  const [error, setError] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [matchSort, setMatchSort] = useState(false);
  const featuredScrollerRef = useRef<HTMLDivElement>(null);

  const currentPage = Number(searchParams.get("page") ?? 1);
  const hasFilters = searchParams.toString().length > 0;

  useEffect(() => {
    const initialParams = new URLSearchParams(searchParams.toString());
    if (initialParams.get("page") === "1") initialParams.delete("page");
    initialParams.sort();

    if (!signedIn && initialParams.toString() === initialKey && initialData) {
      setData(initialData);
      setLoading(false);
      setError(false);
      return;
    }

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
    const tags = searchParams.get("tags");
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
    if (tags) params.set("tags", tags);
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
  }, [searchParams, currentPage, matchSort, signedIn, initialData, initialKey]);

  const goToPage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(page));
    router.push(`/?${params.toString()}#listings`);
  };

  // Same reset as "Browse All Jobs" in the hero: drop every search/filter param
  const clearFilters = () => {
    router.push("/#listings");
  };

  const scrollFeatured = (direction: -1 | 1) => {
    const scroller = featuredScrollerRef.current;
    const firstCard = scroller?.firstElementChild;
    if (!scroller || !firstCard) return;

    const gap = Number.parseFloat(getComputedStyle(scroller).columnGap) || 0;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.scrollBy({
      left: direction * (firstCard.getBoundingClientRect().width + gap),
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  // Toolbar: Sort by Best Match (signed in), Date posted, then stage and sector tags (wraps on small screens).
  // Rendered in every state (loading / error / empty) so the filter never disappears.
  const toolbar = (
    <HStack gap={3} flexWrap="wrap">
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
      <DatePostedFilter />
      <JobTagFilters />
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
        <Center
          py={16}
          px={4}
          bg="surface"
          borderWidth="1px"
          borderColor="line"
          borderRadius="card"
        >
          <Text color="muted" textAlign="center">Couldn&apos;t load jobs. Please try again.</Text>
        </Center>
      </Stack>
    );
  }
  if (!data || data.jobs.length === 0) {
    return (
      <Stack gap={6}>
        {toolbar}
        <Flex
          direction="column"
          align="center"
          textAlign="center"
          gap={3}
          py={16}
          px={4}
          bg="surface"
          borderWidth="1px"
          borderColor="line"
          borderRadius="card"
        >
          <Flex
            align="center"
            justify="center"
            boxSize="48px"
            borderRadius="full"
            bg="brand.subtle"
            color="brand.fg"
          >
            <LuSearch size={22} aria-hidden="true" />
          </Flex>
          <Heading as="h2" size="md" color="text">No jobs match your filters.</Heading>
          <Text color="muted" fontSize="sm" maxW="36ch">
            Try removing a filter or widening your search.
          </Text>
          {hasFilters && (
            <Button
              colorPalette="brand"
              variant="outline"
              size="sm"
              borderRadius="full"
              onClick={clearFilters}
            >
              Clear filters
            </Button>
          )}
        </Flex>
      </Stack>
    );
  }

  const featured = data.jobs.filter((j) => j.is_featured);
  const regular = data.jobs.filter((j) => !j.is_featured);
  const visibleJobs = user ? data.jobs : data.jobs.slice(0, SIGNED_OUT_PREVIEW_COUNT);
  const multipleFeatured = featured.length > 1;

  return (
    <Stack gap={6}>
      {toolbar}

      {user && !matchSort && featured.length > 0 && (
        <Box>
          <Heading as="h2" size="sm" color="muted" fontWeight="600" mb={3}>
            Featured roles
          </Heading>
          <Flex
            ref={featuredScrollerRef}
            gap={4}
            align="stretch"
            overflowX="auto"
            overflowY="hidden"
            pb={2}
            scrollSnapType="x mandatory"
            tabIndex={0}
            role="group"
            aria-label="Featured roles"
            css={{
              overscrollBehaviorX: "contain",
              scrollbarWidth: "thin",
              scrollbarColor: "var(--chakra-colors-brand-400) transparent",
            }}
            _focusVisible={{ outline: "2px solid", outlineColor: "brand.focusRing", outlineOffset: "2px" }}
          >
            {featured.map((job) => (
              <Box
                key={job.id}
                display="flex"
                flex="0 0 auto"
                minW={0}
                // Phones/tablet: ~1 card with the next one peeking.
                // lg and up: exactly 2 cards per view (16px gap = gap={4}).
                w={{
                  base: multipleFeatured ? "85%" : "100%",
                  sm: multipleFeatured ? "min(85%, 420px)" : "min(100%, 520px)",
                  lg: multipleFeatured ? "calc((100% - 16px) / 2)" : "min(100%, 520px)",
                }}
                scrollSnapAlign="start"
              >
                <JobCard job={job} featuredTile />
              </Box>
            ))}
          </Flex>
          {multipleFeatured && (
            <HStack
              gap={2}
              mt={3}
              justify="flex-start"
              display={{
                base: "flex",
                lg: featured.length > 2 ? "flex" : "none",
              }}
            >
              <Button
                type="button"
                size="sm"
                variant="outline"
                colorPalette="brand"
                borderRadius="full"
                aria-label="Scroll featured roles left"
                title="Scroll featured roles left"
                onClick={() => scrollFeatured(-1)}
              >
                <LuChevronLeft />
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                colorPalette="brand"
                borderRadius="full"
                aria-label="Scroll featured roles right"
                title="Scroll featured roles right"
                onClick={() => scrollFeatured(1)}
              >
                <LuChevronRight />
              </Button>
            </HStack>
          )}
        </Box>
      )}

      <Box>
        {user && !matchSort && featured.length > 0 && (
          <Heading as="h2" size="sm" color="muted" fontWeight="600" mb={3}>
            All jobs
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
          px={4}
          bg="brand.subtle"
          borderWidth="1px"
          borderColor="brand.border"
          borderRadius="card"
        >
          <Heading as="p" size="md" color="text" mb={1}>
            {data.total - SIGNED_OUT_PREVIEW_COUNT}+ more jobs waiting
          </Heading>
          <Text color="muted" fontSize="sm" mb={4}>
            Sign in free to see every listing and apply directly.
          </Text>
          <Box
            as="button"
            onClick={() => setModalOpen(true)}
            bg={{ base: "brand.solid", _dark: "brand.300" }}
            color={{ base: "brand.contrast", _dark: "brand.900" }}
            px={6}
            py={2.5}
            minH="44px"
            borderRadius="full"
            fontSize="sm"
            fontWeight="600"
            cursor="pointer"
            transition="background-color 0.15s ease"
            _hover={{ bg: { base: "brand.600", _dark: "brand.200" } }}
            _active={{ bg: { base: "brand.700", _dark: "brand.100" } }}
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