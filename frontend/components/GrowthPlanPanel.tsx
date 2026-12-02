// frontend/components/GrowthPlanPanel.tsx
"use client";
import { Box, Heading, Text, Stack, HStack, Flex, Badge, Button, Progress, Link as ChakraLink } from "@chakra-ui/react";
import { LuCheck } from "react-icons/lu";
import NextLink from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { authedFetch } from "@/lib/api";
import { toaster } from "@/components/ui/toaster";
import { getPlanStatus, featureWithPlan, refreshWithPlan, type PlanStatus } from "@/lib/planApi";
import SelectPlanButton from "./SelectPlanButton";
import CompanyPageEditor from "./CompanyPageEditor";

type Job = { id: string; title: string; is_featured: boolean; featured_until: string | null };

function Meter({ label, used, limit }: { label: string; used: number; limit: number }) {
  return (
    <Box bg="background" borderRadius="md" p={3} border="1px solid" borderColor="border">
      <Flex justify="space-between" mb={2} gap={2}>
        <Text fontSize="sm" color="text">{label}</Text>
        <Text fontSize="sm" fontWeight="600" color="text">{used} / {limit}</Text>
      </Flex>
      <Progress.Root value={used} max={limit} size="sm" colorPalette="brand" aria-label={label}>
        <Progress.Track><Progress.Range /></Progress.Track>
      </Progress.Root>
    </Box>
  );
}

function Perk({ children }: { children: React.ReactNode }) {
  return (
    <HStack align="flex-start" gap={2}>
      <Box color="brand.fg" mt="3px"><LuCheck /></Box>
      <Text fontSize="sm" color="text">{children}</Text>
    </HStack>
  );
}

export default function GrowthPlanPanel() {
  const { user } = useAuth();
  const [status, setStatus] = useState<PlanStatus | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [s, j] = await Promise.all([getPlanStatus(), authedFetch("/api/promote/my-jobs")]);
    let next: PlanStatus | null = null;
    if (s.ok) { next = await s.json(); setStatus(next); }
    if (j.ok) { const d = await j.json(); setJobs(Array.isArray(d) ? d : []); }
    return next;
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const returning = new URLSearchParams(window.location.search).has("plan");
    const tick = async () => {
      let next: PlanStatus | null = null;
      try { next = await load(); } catch { /* shown as empty state */ }
      if (cancelled) return;
      setLoaded(true);
      if (returning && !next?.plan && tries++ < 6) timer = setTimeout(tick, 2000);
    };
    tick();
    return () => { cancelled = true; if (timer) clearTimeout(timer); };
  }, [user, load]);

  const act = async (kind: "feature" | "refresh", jobId: string) => {
    setBusy(`${kind}:${jobId}`);
    try {
      const res = await (kind === "feature" ? featureWithPlan(jobId) : refreshWithPlan(jobId));
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(typeof err?.detail === "string" ? err.detail : "Something went wrong");
      }
      toaster.create({ title: kind === "feature" ? "Listing featured" : "Listing refreshed", type: "success" });
      await load();
    } catch (e) {
      toaster.create({
        title: kind === "feature" ? "Couldn't feature listing" : "Couldn't refresh listing",
        description: e instanceof Error ? e.message : undefined,
        type: "error",
      });
    } finally {
      setBusy(null);
    }
  };

  if (!user || !loaded) return null;

  if (!status?.plan) {
    return (
      <Box bg="surface" border="1px solid" borderColor="border" borderRadius="lg" p={5} mb={6}>
        <Heading size="md" color="text" mb={1}>Get more from every listing</Heading>
        <Text color="gray.600" fontSize="sm" mb={4}>
          Growth: 4 featured listings and 10 refreshes a month. Enterprise: 15 and 30, plus your logo, company page and newsletter feature.
        </Text>
        <Stack direction={{ base: "column", sm: "row" }} gap={3} maxW="520px">
          <SelectPlanButton plan="growth" label="Choose Growth" />
          <SelectPlanButton plan="enterprise" label="Choose Enterprise" />
        </Stack>
      </Box>
    );
  }

  const renews = status.period_end
    ? new Date(status.period_end).toLocaleDateString(undefined, { month: "short", day: "numeric" })
    : "";
  const featuredLeft = status.featured.used < status.featured.limit;
  const refreshLeft = status.refreshes.used < status.refreshes.limit;
  const days = status.support_reply_business_days;
  const dayWord = days === 1 ? "business day" : "business days";

  return (
    <Box bg="surface" border="1px solid" borderColor="border" borderRadius="lg" p={5} mb={6}>
      <Flex justify="space-between" align="center" gap={2} mb={4} wrap="wrap">
        <Heading size="md" color="text">Your {status.plan_name} plan</Heading>
        <Badge colorPalette="brand" variant="subtle">Active until {renews}</Badge>
      </Flex>

      <Stack gap={3} mb={4}>
        <Meter label="Featured listings this month" used={status.featured.used} limit={status.featured.limit} />
        <Meter label="Refreshes this month" used={status.refreshes.used} limit={status.refreshes.limit} />
      </Stack>

      <Stack gap={2} mb={5}>
        <Perk>{status.analytics_days}-day listing analytics are on.</Perk>
        {status.perks.dedicated_contact && status.account_contact_email ? (
          <Perk>
            Dedicated account contact:{" "}
            <ChakraLink href={`mailto:${status.account_contact_email}`} color="brand.fg">
              {status.account_contact_email}
            </ChakraLink>
            . We reply within {days} {dayWord}.
          </Perk>
        ) : (
          status.priority_support && (
            <Perk>Priority email support: sign in and use Contact Support. We reply within {days} {dayWord}.</Perk>
          )
        )}
        {status.perks.partner_strip && <Perk>Your logo appears in the homepage hiring partners strip.</Perk>}
        {status.perks.company_page && status.company_page && (
          <Perk>
            Your company page is live at{" "}
            <ChakraLink as={NextLink} href={`/companies/${status.company_page.domain ?? status.company_page.slug}`} color="brand.fg">
              /companies/{status.company_page.domain ?? status.company_page.slug}
            </ChakraLink>
            .
          </Perk>
        )}
        {status.perks.newsletter && <Perk>Your company is featured in the PerchRole newsletter.</Perk>}
      </Stack>

      <Stack gap={3}>
        {jobs.map((job) => (
          <Flex key={job.id} direction={{ base: "column", sm: "row" }} justify="space-between"
                align={{ base: "stretch", sm: "center" }} gap={3}
                borderTop="1px solid" borderColor="border" pt={3}>
            <Box minW={0}>
              <Text fontWeight="600" color="text" truncate>{job.title}</Text>
              {job.is_featured && job.featured_until && (
                <Badge colorPalette="brand" variant="subtle" mt={1}>
                  Featured until {new Date(job.featured_until).toLocaleDateString()}
                </Badge>
              )}
            </Box>
            <HStack gap={2} flexShrink={0}>
              <Button size="sm" colorPalette="brand" variant="outline"
                      disabled={!refreshLeft} loading={busy === `refresh:${job.id}`}
                      onClick={() => act("refresh", job.id)}>
                Refresh
              </Button>
              <Button size="sm" colorPalette="brand"
                      disabled={job.is_featured || !featuredLeft} loading={busy === `feature:${job.id}`}
                      onClick={() => act("feature", job.id)}>
                Feature
              </Button>
            </HStack>
          </Flex>
        ))}
        {jobs.length === 0 && <Text color="gray.500" fontSize="sm">No listings found for your domain yet.</Text>}
      </Stack>

      {status.perks.company_page && status.company_page && (
        <CompanyPageEditor key={status.company_page.logo_url ?? "no-logo"} page={status.company_page} onSaved={() => { load(); }} />
      )}
    </Box>
  );
}