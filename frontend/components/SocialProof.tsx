// frontend/components/SocialProof.tsx
"use client";
import { Box, Text, HStack, Image, Flex, VisuallyHidden } from "@chakra-ui/react";
import NextLink from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Shimmer from "@/components/ui/shimmer";
import { apiUrl } from "@/lib/apiUrl";

type Company = { name: string; domain: string | null; partner?: boolean; logo_url?: string | null; has_page?: boolean };
type Stats = { total_jobs: number; total_companies: number };

const COPIES = 3;         // full list rendered 3x for a seamless loop (scroll mode only)
const ITEM_W = 64;        // px per logo slot (32px logo + 16px padding each side)
const VISIBLE = 12;       // logos shown at a time
const WINDOW_W = VISIBLE * ITEM_W; // 768px viewport, centered
const MAX_SPEED = 3;      // px per frame at the far edge
const DEAD_ZONE = 0.15;   // calm area around the center (0–1)

type SocialProofProps = {
  initialCompanies?: Company[] | null;
  initialStats?: Stats | null;
};

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(apiUrl(path));
  if (!response.ok) throw new Error(`${path} request failed: ${response.status}`);
  return response.json();
}

export default function SocialProof({ initialCompanies = null, initialStats = null }: SocialProofProps) {
  const [companies, setCompanies] = useState<Company[]>(initialCompanies ?? []);
  const [allCompanies, setAllCompanies] = useState<Company[] | null>(null);
  const [stats, setStats] = useState<Stats | null>(initialStats);
  const [loading, setLoading] = useState(!initialCompanies && !initialStats);
  const [failedLogos, setFailedLogos] = useState<Set<string>>(new Set());
  const [brokenUploads, setBrokenUploads] = useState<Set<string>>(new Set());

  const trackRef = useRef<HTMLDivElement>(null);
  const velocityRef = useRef(0);
  const posRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const requestedRef = useRef(false);
  const staticScrollRef = useRef(0);
  const expandedRef = useRef(false);

  useEffect(() => {
    if (initialCompanies || initialStats) return;
    let cancelled = false;

    Promise.allSettled([
      getJson<Company[]>("/api/companies/featured"),
      getJson<Stats>("/api/jobs/stats"),
    ]).then(([companiesResult, statsResult]) => {
      if (cancelled) return;

      if (companiesResult.status === "fulfilled") {
        setCompanies(Array.isArray(companiesResult.value) ? companiesResult.value : []);
      } else {
        // warn, not error: console.error triggers the Next.js dev overlay
        console.warn("SocialProof: companies unavailable", companiesResult.reason);
      }

      if (statsResult.status === "fulfilled") {
        setStats(statsResult.value ?? null);
      } else {
        console.warn("SocialProof: stats unavailable", statsResult.reason);
      }

      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const visibleCompanies = useMemo(() => companies.filter((c) => c.domain), [companies]);

  // Default 12 first (so the view never jumps), then every other company.
  const fullList = useMemo(() => {
    if (!allCompanies) return null;
    const seen = new Set(visibleCompanies.map((c) => c.name));
    const rest = allCompanies.filter((c) => c.domain && !seen.has(c.name));
    return [...visibleCompanies, ...rest];
  }, [allCompanies, visibleCompanies]);

  const expanded = fullList !== null && fullList.length > visibleCompanies.length;
  const ribbon = expanded && fullList ? fullList : visibleCompanies;

  // Fetch the full list once, on first interaction (hover, focus, or touch).
  const loadAll = () => {
    if (requestedRef.current) return;
    requestedRef.current = true;
    getJson<Company[]>("/api/companies/featured?limit=500")
      .then((data) => setAllCompanies(Array.isArray(data) ? data : []))
      .catch((err) => {
        requestedRef.current = false;
        console.warn("SocialProof: full company list unavailable", err);
      });
  };

  // When switching to scroll mode, land exactly where the centered 12 were: no visual jump.
  useLayoutEffect(() => {
    expandedRef.current = expanded;
    const el = trackRef.current;
    if (!el || !expanded) return;
    const setW = el.scrollWidth / COPIES;
    const base = Math.max(0, (el.clientWidth - visibleCompanies.length * ITEM_W) / 2);
    el.scrollLeft = setW - base + staticScrollRef.current;
    posRef.current = el.scrollLeft;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expanded]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const tick = () => {
    const el = trackRef.current;
    if (!el || !expandedRef.current || velocityRef.current === 0) {
      rafRef.current = null;
      return;
    }
    const setW = el.scrollWidth / COPIES;
    let next = posRef.current + velocityRef.current;
    if (next >= setW * 2) next -= setW;
    else if (next <= 0) next += setW;
    posRef.current = next;
    el.scrollLeft = next;
    rafRef.current = requestAnimationFrame(tick);
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    loadAll();
    if (e.pointerType !== "mouse") return;
    // Pick up wherever the user left the ribbon (after a swipe or keyboard scroll).
    if (trackRef.current) posRef.current = trackRef.current.scrollLeft;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !expandedRef.current) return;
    const el = trackRef.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rect = el.getBoundingClientRect();
    const ratio = ((e.clientX - rect.left) / rect.width) * 2 - 1; // -1 (left) … 1 (right)
    const strength = Math.max(0, (Math.abs(ratio) - DEAD_ZONE) / (1 - DEAD_ZONE));
    velocityRef.current = Math.sign(ratio) * strength * MAX_SPEED;

    if (velocityRef.current !== 0 && rafRef.current === null) {
      rafRef.current = requestAnimationFrame(tick);
    }
  };

  const handlePointerLeave = () => {
    velocityRef.current = 0;
  };

  // Keeps the loop seamless for touch swipes and keyboard scrolling.
  const handleScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    if (!expandedRef.current) {
      staticScrollRef.current = el.scrollLeft;
      return;
    }
    if (velocityRef.current !== 0) return;
    const setW = el.scrollWidth / COPIES;
    if (el.scrollLeft >= setW * 2) el.scrollLeft -= setW;
    else if (el.scrollLeft <= 0) el.scrollLeft += setW;
    posRef.current = el.scrollLeft;
  };

  const renderLogo = (c: Company, isPrimary: boolean) => {
    // Partners can upload their own logo; fall back to the favicon if it's missing or fails.
    const useUpload = Boolean(c.logo_url) && !brokenUploads.has(c.name);
    const src = useUpload && c.logo_url
      ? c.logo_url
      : `https://www.google.com/s2/favicons?domain=${c.domain}&sz=64`;

    const logo = failedLogos.has(c.name) ? (
      <Flex
        boxSize="32px"
        align="center"
        justify="center"
        borderRadius="field"
        bg="background"
        border="1px solid"
        borderColor="line"
        title={c.name}
      >
        <Text fontSize="xs" fontWeight="700" color="text">
          {c.name.trim().slice(0, 1).toUpperCase()}
        </Text>
      </Flex>
    ) : (
      <Image
        src={src}
        alt={isPrimary ? c.name : ""}
        boxSize="32px"
        p="3px"
        bg="white"
        borderRadius="field"
        objectFit="contain"
        opacity={useUpload ? 1 : 0.7}
        // White tile keeps dark favicons visible in dark mode, where they also stay full opacity
        _dark={{ opacity: 1 }}
        title={c.name}
        draggable={false}
        transition="opacity 0.15s ease, transform 0.15s ease"
        _hover={c.has_page ? { opacity: 1, transform: "scale(1.1)" } : { transform: "scale(1.1)" }}
        css={{ "@media (prefers-reduced-motion: reduce)": { transition: "none" } }}
        onError={() =>
          useUpload
            ? setBrokenUploads((prev) => new Set(prev).add(c.name))
            : setFailedLogos((prev) => new Set(prev).add(c.name))
        }
      />
    );

    // Enterprise partners with a live company page link to it; other logos stay plain.
    // Duplicate copies are skipped by keyboard focus.
    return c.has_page ? (
      <Box
        asChild
        display="block"
        borderRadius="field"
        _focusVisible={{ outline: "2px solid", outlineColor: "brand.focusRing", outlineOffset: "2px" }}
      >
        <NextLink
          href={`/companies/${c.domain}`}
          aria-label={`${c.name} jobs`}
          tabIndex={isPrimary ? undefined : -1}
        >
          {logo}
        </NextLink>
      </Box>
    ) : (
      logo
    );
  };

  if (loading) {
    return (
      <Box
        py={8}
        borderTop="1px solid"
        borderBottom="1px solid"
        borderColor="line"
        bg="surface"
        role="status"
        aria-busy="true"
      >
        <VisuallyHidden>Loading companies</VisuallyHidden>
        <Flex justify="center" mb={4}>
          <Shimmer h="14px" w="240px" maxW="70%" />
        </Flex>
        <HStack justify="center" gap={8} flexWrap="wrap" px={4}>
          {[...Array(8)].map((_, i) => (
            <Shimmer key={i} boxSize="32px" />
          ))}
        </HStack>
      </Box>
    );
  }

  // Hide the section only if BOTH stats and logos are unavailable.
  if (!stats && visibleCompanies.length === 0) return null;

  return (
    <Box py={8} borderTop="1px solid" borderBottom="1px solid" borderColor="line" bg="surface">
      {stats && (
        <Text
          textAlign="center"
          color="muted"
          fontSize={{ base: "sm", md: "md" }}
          px={4}
          mb={visibleCompanies.length > 0 ? 4 : 0}
        >
          <Text as="span" fontFamily="heading" fontWeight="700" color={{ base: "brand.500", _dark: "brand.300" }}>
            {stats.total_jobs}+
          </Text>{" "}
          live roles across{" "}
          <Text as="span" fontFamily="heading" fontWeight="700" color={{ base: "brand.500", _dark: "brand.300" }}>
            {stats.total_companies}
          </Text>{" "}
          companies
        </Text>
      )}
      {visibleCompanies.length > 0 && (
        // Outer padding keeps the window off the screen edges at 360px.
        <Box px={4}>
          {/* The window: exactly 12 logos wide, centered. It never spans edge to edge. */}
          <Box
            ref={trackRef}
            role="region"
            aria-label="Companies hiring on PerchRole"
            tabIndex={0}
            w="100%"
            maxW={`${WINDOW_W}px`}
            mx="auto"
            overflowX="auto"
            overflowY="hidden"
            cursor={expanded ? { base: "default", md: "ew-resize" } : "default"}
            onPointerEnter={handlePointerEnter}
            onPointerDown={loadAll}
            onFocus={loadAll}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            onScroll={handleScroll}
            css={{
              scrollbarWidth: "none",
              "&::-webkit-scrollbar": { display: "none" },
              ...(expanded
                ? {
                    maskImage: "linear-gradient(to right, transparent, black 16px, black calc(100% - 16px), transparent)",
                    WebkitMaskImage: "linear-gradient(to right, transparent, black 16px, black calc(100% - 16px), transparent)",
                  }
                : {}),
            }}
            _focusVisible={{ outline: "2px solid", outlineColor: "brand.focusRing", outlineOffset: "2px", borderRadius: "field" }}
          >
            {/* Centered when it fits; starts at the left (and is swipeable) on narrow screens. */}
            <Flex w="max-content" mx="auto" align="center" wrap="nowrap">
              {Array.from({ length: expanded ? COPIES : 1 }).flatMap((_, copy) => {
                const isPrimary = expanded ? copy === 1 : true;
                return ribbon.map((c) => (
                  <Flex
                    key={`${copy}-${c.name}`}
                    w={`${ITEM_W}px`}
                    flexShrink={0}
                    justify="center"
                    py={1}
                    aria-hidden={isPrimary ? undefined : true}
                  >
                    {renderLogo(c, isPrimary)}
                  </Flex>
                ));
              })}
            </Flex>
          </Box>
        </Box>
      )}
    </Box>
  );
}