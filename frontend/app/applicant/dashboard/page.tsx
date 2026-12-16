// frontend/app/applicant/dashboard/page.tsx
"use client";
import { Box, Button, Flex, Heading, HStack, Image, SimpleGrid, Text } from "@chakra-ui/react";
import { Suspense, useEffect, useState, useCallback, useRef } from "react"; // CHANGED (ATS paywall): + Suspense
import {
  LuArrowRight, LuAward, LuBriefcase, LuCircle, LuCircleCheck, LuFileCheck, LuFileSearch,
  LuFileText, LuImage, LuLayoutDashboard, LuListChecks, LuTarget, LuUser, LuUserCheck,
} from "react-icons/lu";
import { useAuth } from "@/lib/AuthContext";
import { useRouter } from "next/navigation";
import {
  authedFetch, saveJob, markApplied, hideJob, getApplicantProfile,
  getApplicantSummaryText, // NEW (summary)
  ApplicantProfile,
} from "@/lib/api";
import { toaster } from "@/components/ui/toaster";
import { apiUrl } from "@/lib/apiUrl";
import { AVATAR_OPTIONS } from "@/lib/avatars";
import ApplicantProfileCard, { expertiseLabel } from "@/components/ApplicantProfileCard";
import CVUploadSection from "@/components/CVUploadSection";
import ApplicantSummaryCard from "@/components/ApplicantSummaryCard";
import ProfileManagementCard from "@/components/ProfileManagementCard";
import ATSScanCard from "@/components/ATSScanCard"; // NEW (ATS paywall)
import DashboardTabs, { type TabDef } from "@/components/applicant/dashboard/DashboardTabs";
import TabPanel, { CardSlot } from "@/components/applicant/dashboard/TabPanel";
import { StatCard, StatGrid } from "@/components/applicant/dashboard/StatCard";
import OverviewPanel from "@/components/applicant/dashboard/OverviewPanel";
import DocumentsPanel from "@/components/applicant/dashboard/DocumentsPanel";
import JobsPanel from "@/components/applicant/dashboard/JobsPanel";
import { useHashTab } from "@/components/applicant/dashboard/useHashTab";
import { useAtsQuota } from "@/components/applicant/dashboard/useAtsQuota";
import {
  TAB_KEYS,
  type DashboardTabKey, type EnrichedEntry, type JobStatus, type SavedJobEntry,
} from "@/components/applicant/dashboard/model";

const TABS: readonly TabDef<DashboardTabKey>[] = [
  { key: "overview", label: "Overview", icon: <LuLayoutDashboard aria-hidden /> },
  { key: "profile", label: "Profile", icon: <LuUser aria-hidden /> },
  { key: "cv-ats", label: "CV & ATS", icon: <LuFileCheck aria-hidden /> },
  { key: "documents", label: "Documents", icon: <LuFileText aria-hidden /> },
  { key: "jobs", label: "Jobs", icon: <LuBriefcase aria-hidden /> },
];

// Returning from Paystack (?reference=ATS...) lands on the tab that confirms the payment.
// Module-level so the hook's effect gets a stable function.
const resolvePaystackReturn = (): DashboardTabKey | null =>
  new URLSearchParams(window.location.search).get("reference")?.startsWith("ATS") ? "cv-ats" : null;

const countWords = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);

export default function ApplicantDashboard() {
  const { user, loading } = useAuth();
  const userId = user?.id ?? null;
  const router = useRouter();
  const [entries, setEntries] = useState<EnrichedEntry[]>([]);
  const [fetching, setFetching] = useState(true);
  const [activeTab, selectTab] = useHashTab<DashboardTabKey>(TAB_KEYS, "overview", resolvePaystackReturn);
  const [jobStatus, setJobStatus] = useState<JobStatus>("saved");

  const [profileLoading, setProfileLoading] = useState(true);
  const [fullName, setFullName] = useState("");
  const [expertise, setExpertise] = useState<string[]>([]);
  const [avatarId, setAvatarId] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [cvFilename, setCvFilename] = useState<string | null>(null);
  const [hasMatchScore, setHasMatchScore] = useState(false);
  const [profileSummary, setProfileSummary] = useState(""); // NEW (summary)
  const [profileEditing, setProfileEditing] = useState(false); // NEW (collapse): My Profile edit form is open

  const profileInFlightRef = useRef(false);
  const savedJobsInFlightRef = useRef(false);

  const atsQuota = useAtsQuota(Boolean(userId));

  useEffect(() => {
    if (!loading && !user) router.replace("/");
  }, [loading, user, router]);

  const loadProfile = useCallback(async () => {
    if (!userId || profileInFlightRef.current) return;
    profileInFlightRef.current = true;
    setProfileLoading(true);
    try {
      const res = await getApplicantProfile();
      if (!res.ok) throw new Error("Failed to load profile");
      const data: ApplicantProfile = await res.json();
      setFullName(data.full_name ?? "");
      setExpertise(data.expertise ? [data.expertise] : []);
      setAvatarId(data.avatar_id ?? null);
      setAvatarUrl(data.avatar_url ?? null);
      setCvFilename(data.cv_filename ?? null);
      setHasMatchScore(data.has_match_score ?? false);

      // NEW (summary): the summary lives on its own endpoint. A failed fetch
      // returns null and leaves any summary already on screen untouched.
      const summaryText = await getApplicantSummaryText();
      if (summaryText !== null) {
        setProfileSummary(summaryText);
      }
    } catch {
      toaster.create({ title: "Couldn't load your profile", type: "error" });
    } finally {
      setProfileLoading(false);
      profileInFlightRef.current = false;
    }
  }, [userId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const loadSavedJobs = useCallback(async () => {
    if (!userId || savedJobsInFlightRef.current) return;
    savedJobsInFlightRef.current = true;
    setFetching(true);
    try {
      const res = await authedFetch("/api/saved-jobs");
      if (!res.ok) throw new Error("Failed to load saved jobs");
      const savedJobs: SavedJobEntry[] = await res.json();

      const enriched: EnrichedEntry[] = await Promise.all(
        savedJobs.map(async (entry) => {
          try {
            const jobRes = await fetch(apiUrl(`/api/jobs/${entry.job_id}`));
            const job = jobRes.ok ? await jobRes.json() : null;
            return { ...entry, job };
          } catch {
            return { ...entry, job: null };
          }
        })
      );

      setEntries(enriched);
    } catch {
      toaster.create({ title: "Couldn't load your dashboard", type: "error" });
    } finally {
      setFetching(false);
      savedJobsInFlightRef.current = false;
    }
  }, [userId]);

  useEffect(() => {
    loadSavedJobs();
  }, [loadSavedJobs]);

  const handleStatusChange = async (jobId: string, action: JobStatus) => {
    try {
      const res =
        action === "saved" ? await saveJob(jobId)
        : action === "applied" ? await markApplied(jobId)
        : await hideJob(jobId);

      if (!res.ok) throw new Error();
      toaster.create({ title: "Updated", type: "success" });
      loadSavedJobs();
    } catch {
      toaster.create({ title: "Something went wrong", type: "error" });
    }
  };

  // A saved or generated summary updates the profile text shown in My Profile
  const handleSummarySaved = (text: string) => {
    setProfileSummary(text);
  };

  // Overview stats and Recent activity jump straight to a job status
  const openJobs = (status: JobStatus) => {
    setJobStatus(status);
    selectTab("jobs");
  };

  // Display-only values for the stepper, header and per-tab stats
  const displayName = fullName.trim();
  const profileReady = Boolean(displayName && expertise[0]);
  const showNameHeader = displayName.length > 0 && !profileEditing; // appears once the profile is saved
  const avatarOption = avatarId ? AVATAR_OPTIONS.find((a) => a.id === avatarId) : undefined;
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  const summaryWords = countWords(profileSummary);

  const STEPS = [
    { label: "Profile saved", done: profileReady },
    { label: "CV uploaded", done: Boolean(cvFilename) },
    { label: "ATS scanned", done: hasMatchScore },
  ];

  const nextStep = !profileReady ? "Complete profile" : !cvFilename ? "Upload CV" : !hasMatchScore ? "Run ATS scan" : "All set";

  if (loading || !user) return null;

  return (
    <Box
      bg="background"
      backgroundImage="linear-gradient(to right in oklab, {colors.brand.100} 0%, {colors.background} 78%)"
      _dark={{ backgroundImage: "none" }}
      minH="100vh"
    >
      {/* Progress stepper strip */}
      <Box bg="surface" borderBottom="1px solid {colors.line}">
        <HStack
          as="ol"
          maxW="1100px"
          mx="auto"
          px={4}
          py={3}
          gap={{ base: 3, sm: 5 }}
          flexWrap="wrap"
          listStyleType="none"
          aria-label="Profile progress"
        >
          {STEPS.map((step, i) => (
            <HStack
              as="li"
              key={step.label}
              gap={{ base: 2, sm: 4 }}
              aria-label={`${step.label}: ${step.done ? "complete" : "not yet"}`}
            >
              <HStack gap={1.5} color={step.done ? "brand.fg" : "muted"} fontSize="sm" fontWeight="500">
                {step.done ? (
                  <Box as={LuCircleCheck} color="brand.focusRing" fontSize="18px" aria-hidden />
                ) : (
                  <Box as={LuCircle} fontSize="18px" aria-hidden />
                )}
                <Text as="span">{step.label}</Text>
              </HStack>
              {i < STEPS.length - 1 && <Box as={LuArrowRight} color="muted" fontSize="14px" aria-hidden />}
            </HStack>
          ))}
        </HStack>
      </Box>

      <Box maxW="1100px" mx="auto" mt={8} px={4} pb={16}>
        {/* Header: avatar ring + name once the profile is saved */}
        <Flex
          as="header"
          direction={{ base: "column", md: "row" }}
          align="center"
          gap={{ base: 5, md: 8 }}
          mb={8}
          textAlign={{ base: "center", md: "left" }}
        >
          {showNameHeader && (
            <Flex
              boxSize={{ base: "104px", md: "128px" }}
              flexShrink={0}
              p="4px"
              borderRadius="full"
              border="3px solid"
              borderColor="brand.focusRing"
              bg="surface"
              boxShadow="card"
              align="center"
              justify="center"
              overflow="hidden"
            >
              <Flex
                w="full"
                h="full"
                borderRadius="full"
                overflow="hidden"
                align="center"
                justify="center"
                bg="brand.muted"
                color="brand.fg"
                fontWeight="700"
                fontSize="3xl"
              >
                {avatarUrl ? (
                  <Image src={avatarUrl} alt="" w="full" h="full" objectFit="cover" />
                ) : avatarOption ? (
                  avatarOption.Svg
                ) : (
                  initials
                )}
              </Flex>
            </Flex>
          )}

          <Box minW={0}>
            {showNameHeader ? (
              <>
                <Text fontSize="xs" fontWeight="600" textTransform="uppercase" letterSpacing="0.14em" color="muted">
                  My Dashboard
                </Text>
                <Heading as="h1" size="2xl" color="text" lineHeight="1.1" overflowWrap="anywhere">
                  {displayName}
                </Heading>
                {expertise[0] && (
                  <Text color="brand.fg" fontWeight="500" mt={1}>{expertiseLabel(expertise[0])}</Text>
                )}
                {profileSummary.trim() && (
                  <Text
                    mt={2}
                    maxW="650px"
                    color="muted"
                    fontSize="sm"
                    lineHeight="1.7"
                    textAlign={{ base: "center", md: "left" }}
                    whiteSpace="pre-wrap"
                  >
                    {profileSummary.trim()}
                  </Text>
                )}
              </>
            ) : (
              <>
                <Heading as="h1" size="lg" mb={1}>My Dashboard</Heading>
                <Text color="muted">Track the roles you've saved, applied to, or hidden.</Text>
                {!displayName && (
                  <Button
                    size="sm"
                    variant="outline"
                    colorPalette="brand"
                    borderRadius="full"
                    px={5}
                    mt={3}
                    onClick={() => selectTab("profile")}
                  >
                    Set up My Profile
                  </Button>
                )}
              </>
            )}
          </Box>
        </Flex>

        <DashboardTabs tabs={TABS} active={activeTab} onChange={selectTab} label="Dashboard sections" />

        {/* OVERVIEW */}
        <TabPanel id="overview" active={activeTab === "overview"}>
          <OverviewPanel
            entries={entries}
            fetching={fetching}
            cvFilename={cvFilename}
            onOpenTab={selectTab}
            onOpenJobs={openJobs}
          />
        </TabPanel>

        {/* PROFILE */}
        <TabPanel id="profile" active={activeTab === "profile"}>
          <StatGrid>
            <StatCard
              icon={<LuUserCheck />}
              label="Profile"
              value={profileReady ? "Complete" : "Incomplete"}
              hint={profileReady ? undefined : "Add name and expertise"}
            />
            <StatCard icon={<LuAward />} label="Expertise" value={expertise[0] ? expertiseLabel(expertise[0]) : "Not set"} />
            <StatCard icon={<LuFileText />} label="Summary" value={summaryWords ? `${summaryWords} words` : "Not added"} />
            <StatCard icon={<LuImage />} label="Photo" value={avatarUrl ? "Uploaded" : avatarId ? "Avatar" : "None"} />
          </StatGrid>

          {!profileLoading && (
            <>
              {/* My Profile holds the Profile Summary (editor + saved view) via summarySlot */}
              <ApplicantProfileCard
                fullName={fullName}
                expertise={expertise}
                avatarId={avatarId}
                avatarUrl={avatarUrl}
                summary={profileSummary} // NEW (summary)
                onFullNameChange={setFullName}
                onExpertiseChange={setExpertise}
                onAvatarChange={setAvatarId}
                onAvatarUrlChange={setAvatarUrl}
                onSaved={loadProfile}
                onEditingChange={setProfileEditing} // NEW (collapse)
                summarySlot={
                  // headline + 30-50 word professional summary (typed or generated from CV)
                  <ApplicantSummaryCard
                    embedded
                    fullName={fullName}
                    expertise={expertise[0] ?? ""}
                    avatarUrl={avatarUrl}
                    cvFilename={cvFilename}
                    onSummarySaved={handleSummarySaved}
                  />
                }
              />

              {/* remove CV / reset profile details. loadProfile re-fetches and remounts the cards above with fresh data */}
              <ProfileManagementCard cvFilename={cvFilename} onChanged={loadProfile} />
            </>
          )}
        </TabPanel>

        {/* CV & ATS */}
        <TabPanel id="cv-ats" active={activeTab === "cv-ats"}>
          <StatGrid>
            <StatCard icon={<LuFileText />} label="CV" value={cvFilename ? "On file" : "Not added"} />
            <StatCard icon={<LuTarget />} label="Match scoring" value={hasMatchScore ? "Live" : "Off"} />
            <StatCard
              icon={<LuFileSearch />}
              label="ATS scans"
              value={atsQuota ? (atsQuota.locked ? "Locked" : `${atsQuota.remaining} left`) : "–"}
            />
            <StatCard icon={<LuListChecks />} label="Next step" value={nextStep} />
          </StatGrid>

          {!profileLoading && (
            /* Suspense is required because ATSScanCard reads ?reference= (Paystack return) via useSearchParams */
            <SimpleGrid columns={{ base: 1, lg: 2 }} gap={6} alignItems="start">
              <CardSlot>
                <CVUploadSection
                  cvFilename={cvFilename}
                  hasMatchScore={hasMatchScore}
                  onCvUploaded={setCvFilename}
                  onMatchScoreUpdated={setHasMatchScore}
                />
              </CardSlot>
              <CardSlot>
                <Suspense fallback={null}>
                  <ATSScanCard />
                </Suspense>
              </CardSlot>
            </SimpleGrid>
          )}
        </TabPanel>

        {/* DOCUMENTS */}
        <TabPanel id="documents" active={activeTab === "documents"}>
          <DocumentsPanel profileReady={profileReady} />
        </TabPanel>

        {/* JOBS */}
        <TabPanel id="jobs" active={activeTab === "jobs"}>
          <JobsPanel
            entries={entries}
            fetching={fetching}
            status={jobStatus}
            onStatusSelect={setJobStatus}
            onJobAction={handleStatusChange}
          />
        </TabPanel>
      </Box>
    </Box>
  );
}