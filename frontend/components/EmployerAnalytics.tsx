// frontend/components/EmployerAnalytics.tsx
"use client";

import { useEffect, useState } from "react";
import NextLink from "next/link";
import { LuLock } from "react-icons/lu";
import {
  Box, Button, Center, CloseButton, Dialog, Flex, Heading, Link as ChakraLink,
  Portal, SimpleGrid, Stack, Text,
} from "@chakra-ui/react";
import { EMPLOYER_PLANS, EMPLOYER_PLAN_ORDER } from "@/lib/pricing";
import { apiUrl } from "@/lib/apiUrl";

type Day = { day: string; views: number; apply_clicks: number };
type Listing = { id: string; title: string; views: number; apply_clicks: number };
type Summary = {
  days: number;
  totals: { views: number; apply_clicks: number };
  series: Day[];
  listings: Listing[];
};

const RANGES = [7, 14, 30] as const;
const rate = (views: number, clicks: number) =>
  views > 0 ? `${Math.round((clicks / views) * 100)}%` : "–";

// Widest preset that fits inside the plan's analytics window.
const maxRange = (days: number): number => [...RANGES].filter((r) => r <= days).pop() ?? RANGES[0];

// Cheapest plan whose window covers `days` (used in the upgrade hint).
const planFor = (days: number): string | undefined =>
  EMPLOYER_PLAN_ORDER.map((id) => EMPLOYER_PLANS[id]).find((p) => p.limits.analyticsDays >= days)?.name;

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <Box bg="background" borderRadius="md" px={{ base: 3, md: 4 }} py={3} minW={0}>
      <Text fontSize={{ base: "xl", md: "2xl" }} fontWeight="semibold" color="text" lineHeight="1.1">
        {value}
      </Text>
      <Text fontSize="xs" color="text" opacity={0.7} mt={1}>
        {label}
      </Text>
    </Box>
  );
}

function Swatch({ kind, label }: { kind: "views" | "clicks"; label: string }) {
  const light = kind === "views" ? "brand.500" : "brand.700";
  const dark = kind === "views" ? "brand.400" : "brand.300";
  return (
    <Flex align="center" gap={2}>
      <Box w="10px" h="10px" borderRadius="sm" bg={light} _dark={{ bg: dark }} />
      <Text fontSize="xs" color="text" opacity={0.7}>
        {label}
      </Text>
    </Flex>
  );
}

export default function EmployerAnalytics({ accessToken }: { accessToken?: string }) {
  const [range, setRange] = useState<number>(14);
  const [data, setData] = useState<Summary | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorCode, setErrorCode] = useState<string | null>(null);

  // Widest window this employer's plan allows. null = unknown (nothing is locked in the UI;
  // the backend is what actually enforces the limit).
  const [allowedDays, setAllowedDays] = useState<number | null>(null);
  const [accessReady, setAccessReady] = useState(false);
  const [selectedChart, setSelectedChart] = useState<"volume" | "trend" | "mix" | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    const ctrl = new AbortController();
    fetch(apiUrl("/api/promote/entitlements"), {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: ctrl.signal,
    })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((json: { analytics_days?: number }) => {
        const days = typeof json.analytics_days === "number" ? json.analytics_days : null;
        setAllowedDays(days);
        if (days !== null) setRange((current) => Math.min(current, maxRange(days)));
        setAccessReady(true);
      })
      .catch((e) => {
        if (e?.name !== "AbortError") setAccessReady(true);
      });
    return () => ctrl.abort();
  }, [accessToken]);

  useEffect(() => {
    if (!accessToken || !accessReady) return;
    const ctrl = new AbortController();
    setStatus("loading");
    setErrorCode(null);
    fetch(apiUrl(`/api/analytics/employer/summary?days=${range}`), {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: ctrl.signal,
    })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((json: Summary) => {
        setData(json);
        setStatus("ready");
      })
      .catch((e) => {
        if (e?.name === "AbortError") return;
        setErrorCode(/^\d+$/.test(e?.message ?? "") ? e.message : null);
        setStatus("error");
      });
    return () => ctrl.abort();
  }, [accessToken, accessReady, range]);

  const max = data ? Math.max(1, ...data.series.map((d) => Math.max(d.views, d.apply_clicks))) : 1;
  const hasActivity = !!data && (data.totals.views > 0 || data.totals.apply_clicks > 0);

  const peakViews = data?.series.reduce<Day | null>(
    (peak, day) => !peak || day.views > peak.views ? day : peak,
    null,
  );
  const peakClicks = data?.series.reduce<Day | null>(
    (peak, day) => !peak || day.apply_clicks > peak.apply_clicks ? day : peak,
    null,
  );
  const combined = data ? data.totals.views + data.totals.apply_clicks : 0;
  const viewShare = combined > 0 && data ? Math.round((data.totals.views / combined) * 100) : 0;
  const clickShare = combined > 0 ? 100 - viewShare : 0;

  const lockedAny = allowedDays !== null && RANGES.some((r) => r > allowedDays);
  const upgradePlans =
    allowedDays === null
      ? ""
      : EMPLOYER_PLAN_ORDER.map((id) => EMPLOYER_PLANS[id])
          .filter((p) => p.limits.analyticsDays > allowedDays)
          .map((p) => p.name)
          .join(" and ");

  return (
    <Box
      as="section"
      aria-labelledby="employer-analytics-title"
      bg="surface"
      borderWidth="1px"
      borderColor="line"
      borderRadius="lg"
      p={{ base: 4, md: 6 }}
      mb={6}
    >
      <Flex justify="space-between" align="flex-start" gap={3} wrap="wrap" mb={lockedAny ? 2 : 4}>
        <Box minW={0}>
          <Heading as="h2" id="employer-analytics-title" size="md" color="text">
            Listing performance
          </Heading>
          <Text fontSize="sm" color="text" opacity={0.7} mt={1}>
            Views and apply clicks on your listings.
          </Text>
        </Box>
        <Flex gap={1} role="group" aria-label="Date range">
          {RANGES.map((r) => {
            const locked = allowedDays !== null && r > allowedDays;
            if (locked) {
              return (
                <Button key={r} asChild size="sm" colorPalette="brand" variant="outline">
                  <NextLink
                    href="/pricing"
                    aria-label={`${r} days: available on ${planFor(r) ?? "a higher plan"}. See plans`}
                  >
                    {r} days <LuLock aria-hidden="true" />
                  </NextLink>
                </Button>
              );
            }
            const active = r === range;
            return (
              <Button
                key={r}
                size="sm"
                colorPalette="brand"
                variant={active ? "solid" : "outline"}
                aria-pressed={active}
                onClick={() => setRange(r)}
              >
                {r} days
              </Button>
            );
          })}
        </Flex>
      </Flex>

      {lockedAny && (
        <Text fontSize="xs" color="text" opacity={0.7} mb={4}>
          Longer history is available on {upgradePlans}.{" "}
          <ChakraLink asChild color="brand.fg" textDecoration="underline">
            <NextLink href="/pricing">See plans</NextLink>
          </ChakraLink>
        </Text>
      )}

      {status === "error" && (
        <Text role="alert" fontSize="sm" color="text">
          Couldn’t load your stats. Refresh the page, or try again in a minute.
          {errorCode && (
            <Text as="span" display="block" fontSize="xs" opacity={0.7} mt={1}>
              Error {errorCode}
            </Text>
          )}
        </Text>
      )}

      {status === "loading" && !data && (
        <Text fontSize="sm" color="text" opacity={0.7} aria-live="polite">
          Loading your stats…
        </Text>
      )}

      {data && status !== "error" && (
        <>
          <SimpleGrid columns={3} gap={{ base: 2, md: 3 }} mb={5}>
            <Tile label="Views" value={data.totals.views.toLocaleString()} />
            <Tile label="Apply clicks" value={data.totals.apply_clicks.toLocaleString()} />
            <Tile label="Click rate" value={rate(data.totals.views, data.totals.apply_clicks)} />
          </SimpleGrid>

          {!hasActivity ? (
            <Text fontSize="sm" color="text" opacity={0.8}>
              No activity yet. Views and apply clicks show up here shortly after the first visit.
            </Text>
          ) : (
            <SimpleGrid columns={{ base: 1, lg: 3 }} gap={3} mb={5}>
              <Box
                as="button"
                onClick={() => setSelectedChart("volume")}
                aria-label="Expand daily volume graph"
                bg="background"
                borderWidth="1px"
                borderColor="line"
                borderRadius="md"
                p={4}
                minH="230px"
                textAlign="left"
                cursor="pointer"
                transition="box-shadow 0.15s ease, border-color 0.15s ease"
                _hover={{ boxShadow: "card", borderColor: "brand.focusRing" }}
                _focusVisible={{ outline: "2px solid", outlineColor: "brand.focusRing", outlineOffset: "2px" }}
                _motionReduce={{ transition: "none" }}
              >
                <Text fontSize="sm" fontWeight="600" color="text" mb={3}>Daily volume</Text>
                <Flex gap={4} mb={3}>
                  <Swatch kind="views" label="Views" />
                  <Swatch kind="clicks" label="Apply clicks" />
                </Flex>
                <Flex
                  role="img"
                  aria-label={`Daily views and apply clicks for the last ${data.days} days. ${data.totals.views} views and ${data.totals.apply_clicks} apply clicks in total.`}
                  align="flex-end"
                  gap={{ base: "2px", md: "3px" }}
                  h="132px"
                  borderBottomWidth="1px"
                  borderColor="line"
                >
                  {data.series.map((d) => (
                    <Flex
                      key={d.day}
                      flex="1"
                      minW={0}
                      h="100%"
                      align="flex-end"
                      gap="1px"
                      title={`${d.day}: ${d.views} views, ${d.apply_clicks} apply clicks`}
                    >
                      <Box
                        flex="1"
                        borderTopRadius="2px"
                        bg="brand.500"
                        _dark={{ bg: "brand.400" }}
                        h={`${(d.views / max) * 100}%`}
                        minH={d.views ? "2px" : "0"}
                      />
                      <Box
                        flex="1"
                        borderTopRadius="2px"
                        bg="brand.700"
                        _dark={{ bg: "brand.300" }}
                        h={`${(d.apply_clicks / max) * 100}%`}
                        minH={d.apply_clicks ? "2px" : "0"}
                      />
                    </Flex>
                  ))}
                </Flex>
                <Flex justify="space-between" mt={1}>
                  <Text fontSize="xs" color="text" opacity={0.6}>{data.series[0]?.day.slice(5)}</Text>
                  <Text fontSize="xs" color="text" opacity={0.6}>{data.series[data.series.length - 1]?.day.slice(5)}</Text>
                </Flex>
              </Box>

              <Box
                as="button"
                onClick={() => setSelectedChart("trend")}
                aria-label="Expand activity trend graph"
                bg="background"
                borderWidth="1px"
                borderColor="line"
                borderRadius="md"
                p={4}
                minH="230px"
                textAlign="left"
                cursor="pointer"
                transition="box-shadow 0.15s ease, border-color 0.15s ease"
                _hover={{ boxShadow: "card", borderColor: "brand.focusRing" }}
                _focusVisible={{ outline: "2px solid", outlineColor: "brand.focusRing", outlineOffset: "2px" }}
                _motionReduce={{ transition: "none" }}
              >
                <Text fontSize="sm" fontWeight="600" color="text" mb={3}>Activity trend</Text>
                <Box
                  role="img"
                  aria-label={`Line graph of views and apply clicks over ${data.days} days`}
                  h="150px"
                  position="relative"
                  mt={2}
                >
                  <svg width="100%" height="100%" viewBox="0 0 600 150" preserveAspectRatio="none" aria-hidden="true">
                    {[30, 60, 90, 120].map((y) => (
                      <line key={y} x1="0" x2="600" y1={y} y2={y} stroke="#E5E3DD" strokeWidth="1" />
                    ))}
                    {(["views", "apply_clicks"] as const).map((kind) => {
                      const points = data.series.map((d, index) => {
                        const value = d[kind];
                        const x = data.series.length === 1 ? 300 : (index / (data.series.length - 1)) * 600;
                        const y = 140 - (value / max) * 120;
                        return `${x},${y}`;
                      }).join(" ");
                      return (
                        <g key={kind}>
                          <polyline
                            points={points}
                            fill="none"
                            stroke={kind === "views" ? "#2F4F3F" : "#9CC5AE"}
                            strokeWidth="5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            vectorEffect="non-scaling-stroke"
                          />
                          {data.series.map((d, index) => {
                            const value = d[kind];
                            const x = data.series.length === 1 ? 300 : (index / (data.series.length - 1)) * 600;
                            const y = 140 - (value / max) * 120;
                            return value > 0 ? (
                              <circle
                                key={d.day}
                                cx={x}
                                cy={y}
                                r="5"
                                fill={kind === "views" ? "#2F4F3F" : "#9CC5AE"}
                                stroke="surface"
                                strokeWidth="2"
                              />
                            ) : null;
                          })}
                        </g>
                      );
                    })}
                  </svg>
                </Box>
                <Flex justify="space-between" mt={1}>
                  <Text fontSize="xs" color="text" opacity={0.6}>{data.series[0]?.day.slice(5)}</Text>
                  <Text fontSize="xs" color="text" opacity={0.6}>{data.series[data.series.length - 1]?.day.slice(5)}</Text>
                </Flex>
              </Box>

              <Box
                as="button"
                onClick={() => setSelectedChart("mix")}
                aria-label="Expand traffic mix graph"
                bg="background"
                borderWidth="1px"
                borderColor="line"
                borderRadius="md"
                p={4}
                minH="230px"
                textAlign="left"
                cursor="pointer"
                transition="box-shadow 0.15s ease, border-color 0.15s ease"
                _hover={{ boxShadow: "card", borderColor: "brand.focusRing" }}
                _focusVisible={{ outline: "2px solid", outlineColor: "brand.focusRing", outlineOffset: "2px" }}
                _motionReduce={{ transition: "none" }}
              >
                <Text fontSize="sm" fontWeight="600" color="text" mb={3}>Traffic mix</Text>
                <Flex align="center" justify="space-around" gap={4} h="150px">
                  {(() => {
                    const combined = data.totals.views + data.totals.apply_clicks;
                    const viewShare = combined > 0 ? (data.totals.views / combined) * 100 : 0;
                    const clickShare = combined > 0 ? (data.totals.apply_clicks / combined) * 100 : 0;
                    return (
                      <>
                        <Box
                          role="img"
                          aria-label={`${Math.round(viewShare)} percent views and ${Math.round(clickShare)} percent apply clicks`}
                          w="118px"
                          h="118px"
                          borderRadius="full"
                          flexShrink={0}
                          style={{
                            background: `conic-gradient(#2F4F3F 0% ${viewShare}%, #9CC5AE ${viewShare}% 100%)`,
                          }}
                          position="relative"
                        >
                          <Center position="absolute" inset="20px" borderRadius="full" bg="background">
                            <Box textAlign="center">
                              <Text fontSize="lg" fontWeight="700" color="text" lineHeight="1">
                                {combined.toLocaleString()}
                              </Text>
                              <Text fontSize="xs" color="text" opacity={0.65}>total</Text>
                            </Box>
                          </Center>
                        </Box>
                        <Stack gap={3}>
                          <Box>
                            <Text fontSize="xs" color="text" opacity={0.65}>Views</Text>
                            <Text fontSize="md" fontWeight="700" color="text">{Math.round(viewShare)}%</Text>
                          </Box>
                          <Box>
                            <Text fontSize="xs" color="text" opacity={0.65}>Apply clicks</Text>
                            <Text fontSize="md" fontWeight="700" color="text">{Math.round(clickShare)}%</Text>
                          </Box>
                        </Stack>
                      </>
                    );
                  })()}
                </Flex>
              </Box>
            </SimpleGrid>
          )}

          {data.listings.length > 0 && (
            <Box as="ul" listStyleType="none" m={0} p={0}>
              {data.listings.map((l) => (
                <Box as="li" key={l.id} py={3} borderTopWidth="1px" borderColor="line">
                  <Text fontWeight="medium" color="text" lineClamp={2} mb={1}>
                    {l.title}
                  </Text>
                  <Flex gap={4} wrap="wrap" fontSize="sm" color="text" opacity={0.8}>
                    <Text>{l.views.toLocaleString()} views</Text>
                    <Text>{l.apply_clicks.toLocaleString()} apply clicks</Text>
                    <Text>{rate(l.views, l.apply_clicks)} click rate</Text>
                  </Flex>
                </Box>
              ))}
            </Box>
          )}
        </>
      )}

      <Dialog.Root
        open={selectedChart !== null}
        onOpenChange={(event) => !event.open && setSelectedChart(null)}
        placement="center"
        scrollBehavior="inside"
      >
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content maxW={{ base: "calc(100vw - 32px)", md: "760px" }}>
              <Dialog.Header>
                <Dialog.Title>
                  {selectedChart === "volume" ? "Daily volume" : selectedChart === "trend" ? "Activity trend" : "Traffic mix"}
                </Dialog.Title>
              </Dialog.Header>
              <Dialog.CloseTrigger asChild><CloseButton size="sm" /></Dialog.CloseTrigger>
              <Dialog.Body>
                {data && selectedChart === "volume" && (
                  <>
                    <Text fontSize="sm" color="muted" mb={4}>
                      {peakViews
                        ? `The busiest day was ${peakViews.day}, with ${peakViews.views} views. Peak apply-click activity was ${peakClicks?.apply_clicks ?? 0} on ${peakClicks?.day ?? "the same period"}.`
                        : "No daily activity is available for this period."}
                    </Text>
                    <Flex gap={4} mb={3}><Swatch kind="views" label="Views" /><Swatch kind="clicks" label="Apply clicks" /></Flex>
                    <Flex align="flex-end" gap={{ base: "2px", md: "5px" }} h="280px" borderBottomWidth="1px" borderColor="line">
                      {data.series.map((day) => (
                        <Flex key={day.day} flex="1" minW={0} h="100%" align="flex-end" gap="2px" title={`${day.day}: ${day.views} views, ${day.apply_clicks} apply clicks`}>
                          <Box flex="1" borderTopRadius="2px" bg="brand.500" _dark={{ bg: "brand.400" }} h={`${(day.views / max) * 100}%`} minH={day.views ? "3px" : "0"} />
                          <Box flex="1" borderTopRadius="2px" bg="brand.700" _dark={{ bg: "brand.300" }} h={`${(day.apply_clicks / max) * 100}%`} minH={day.apply_clicks ? "3px" : "0"} />
                        </Flex>
                      ))}
                    </Flex>
                    <Flex justify="space-between" mt={2}><Text fontSize="xs" color="muted">{data.series[0]?.day.slice(5)}</Text><Text fontSize="xs" color="muted">{data.series[data.series.length - 1]?.day.slice(5)}</Text></Flex>
                  </>
                )}

                {data && selectedChart === "trend" && (() => {
                  const first = data.series[0];
                  const last = data.series[data.series.length - 1];
                  const viewChange = first && last ? last.views - first.views : 0;
                  const trendText = viewChange > 0
                    ? `Views rose from ${first.views} to ${last.views} across this period.`
                    : viewChange < 0
                      ? `Views fell from ${first.views} to ${last.views} across this period.`
                      : `Views remained level at ${last?.views ?? 0} from the first to the last day.`;
                  return (
                    <>
                      <Text fontSize="sm" color="muted" mb={4}>{trendText} {peakClicks ? `The strongest apply-click day was ${peakClicks.day} with ${peakClicks.apply_clicks} clicks.` : ""}</Text>
                      <Flex gap={4} mb={3}><Swatch kind="views" label="Views" /><Swatch kind="clicks" label="Apply clicks" /></Flex>
                      <Box h="300px" role="img" aria-label="Expanded line graph of views and apply clicks">
                        <svg width="100%" height="100%" viewBox="0 0 600 150" preserveAspectRatio="none" aria-hidden="true">
                          {[30, 60, 90, 120].map((y) => <line key={y} x1="0" x2="600" y1={y} y2={y} stroke="#E5E3DD" strokeWidth="1" />)}
                          {(["views", "apply_clicks"] as const).map((kind) => {
                            const points = data.series.map((day, index) => {
                              const x = data.series.length === 1 ? 300 : (index / (data.series.length - 1)) * 600;
                              const y = 140 - (day[kind] / max) * 120;
                              return `${x},${y}`;
                            }).join(" ");
                            return (
                              <g key={kind}>
                                <polyline points={points} fill="none" stroke={kind === "views" ? "#2F4F3F" : "#9CC5AE"} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                                {data.series.map((day, index) => {
                                  const x = data.series.length === 1 ? 300 : (index / (data.series.length - 1)) * 600;
                                  const y = 140 - (day[kind] / max) * 120;
                                  return day[kind] > 0 ? <circle key={day.day} cx={x} cy={y} r="5" fill={kind === "views" ? "#2F4F3F" : "#9CC5AE"} stroke="surface" strokeWidth="2" /> : null;
                                })}
                              </g>
                            );
                          })}
                        </svg>
                      </Box>
                      <Flex justify="space-between" mt={2}><Text fontSize="xs" color="muted">{data.series[0]?.day.slice(5)}</Text><Text fontSize="xs" color="muted">{data.series[data.series.length - 1]?.day.slice(5)}</Text></Flex>
                    </>
                  );
                })()}

                {data && selectedChart === "mix" && (
                  <>
                    <Text fontSize="sm" color="muted" mb={5}>Views account for {viewShare}% of total traffic, while apply clicks account for {clickShare}% across {combined.toLocaleString()} interactions.</Text>
                    <Flex align="center" justify="center" gap={{ base: 8, md: 12 }} wrap="wrap" py={4}>
                      <Box role="img" aria-label={`${viewShare}% views and ${clickShare}% apply clicks`} w="220px" h="220px" borderRadius="full" flexShrink={0} style={{ background: `conic-gradient(#2F4F3F 0% ${viewShare}%, #9CC5AE ${viewShare}% 100%)` }} position="relative">
                        <Center position="absolute" inset="35px" borderRadius="full" bg="surface"><Box textAlign="center"><Text fontSize="2xl" fontWeight="700" color="text" lineHeight="1">{combined.toLocaleString()}</Text><Text fontSize="xs" color="muted">total interactions</Text></Box></Center>
                      </Box>
                      <Stack gap={5}>
                        <Box><Text fontSize="sm" color="muted">Views</Text><Text fontSize="2xl" fontWeight="700" color="text">{viewShare}%</Text><Text fontSize="xs" color="muted">{data.totals.views.toLocaleString()} interactions</Text></Box>
                        <Box><Text fontSize="sm" color="muted">Apply clicks</Text><Text fontSize="2xl" fontWeight="700" color="text">{clickShare}%</Text><Text fontSize="xs" color="muted">{data.totals.apply_clicks.toLocaleString()} interactions</Text></Box>
                      </Stack>
                    </Flex>
                  </>
                )}
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </Box>
  );
}