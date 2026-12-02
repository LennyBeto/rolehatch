// frontend/components/SocialProof.tsx
"use client";
import { Box, Text, HStack, Image, Flex, VisuallyHidden } from "@chakra-ui/react";
import NextLink from "next/link";
import { useEffect, useState } from "react";
import Shimmer from "@/components/ui/shimmer";
import { apiUrl } from "@/lib/apiUrl";

type Company = { name: string; domain: string | null; partner?: boolean; logo_url?: string | null; has_page?: boolean };
type Stats = { total_jobs: number; total_companies: number };

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(apiUrl(path));
  if (!response.ok) throw new Error(`${path} request failed: ${response.status}`);
  return response.json();
}

export default function SocialProof() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [failedLogos, setFailedLogos] = useState<Set<string>>(new Set());
  const [brokenUploads, setBrokenUploads] = useState<Set<string>>(new Set());

  useEffect(() => {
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

  const visibleCompanies = companies.filter((c) => c.domain);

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
          color="gray.600"
          fontSize="sm"
          mb={visibleCompanies.length > 0 ? 4 : 0}
        >
          <Text as="span" fontWeight="700" color="brand.500">{stats.total_jobs}+</Text> live roles across{" "}
          <Text as="span" fontWeight="700" color="brand.500">{stats.total_companies}</Text> companies
        </Text>
      )}
      {visibleCompanies.length > 0 && (
        <HStack justify="center" gap={8} flexWrap="wrap" px={4}>
          {visibleCompanies.map((c) => {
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
                borderRadius="md"
                bg="background"
                border="1px solid"
                borderColor="border"
                title={c.name}
              >
                <Text fontSize="xs" fontWeight="700" color="text">
                  {c.name.trim().slice(0, 1).toUpperCase()}
                </Text>
              </Flex>
            ) : (
              <Image
                src={src}
                alt={c.name}
                boxSize="32px"
                objectFit="contain"
                opacity={useUpload ? 1 : 0.7}
                title={c.name}
                _hover={c.has_page ? { opacity: 1 } : undefined}
                onError={() =>
                  useUpload
                    ? setBrokenUploads((prev) => new Set(prev).add(c.name))
                    : setFailedLogos((prev) => new Set(prev).add(c.name))
                }
              />
            );

            // Enterprise partners with a live company page link to it; other logos stay plain.
            return c.has_page ? (
              <Box
                key={c.name}
                asChild
                borderRadius="md"
                _focusVisible={{ outline: "2px solid", outlineColor: "brand.fg", outlineOffset: "2px" }}
              >
                <NextLink href={`/companies/${c.domain}`} aria-label={`${c.name} jobs`}>
                  {logo}
                </NextLink>
              </Box>
            ) : (
              <Box key={c.name}>{logo}</Box>
            );
          })}
        </HStack>
      )}
    </Box>
  );
}