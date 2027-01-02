// frontend/components/JobCard.tsx
"use client";
import { Box, Heading, Text, Badge, HStack, Button, Flex, Image, Collapsible, Wrap, Dialog, Portal, CloseButton } from "@chakra-ui/react";
import { LuChevronDown, LuLock } from "react-icons/lu";
import { useState } from "react";
import Link from "next/link";
import { formatPostAge } from "@/lib/formatPostAge";
import { salaryFromDescription } from "@/lib/salary";
import { useAuth } from "@/lib/AuthContext";
import { trackListingEvent } from "@/lib/trackEvent";
import SignInModal from "./SignInModal";

type Job = {
  id: string; title: string; location: string | null;
  remote_type: string | null; commitment: string | null;
  level: string | null; tech_stack: string[]; description: string | null;
  salary_min: number | null; salary_max: number | null;
  source: string; source_url: string; is_featured: boolean;
  posted_at: string | null; company_name: string | null; company_domain: string | null;
  open_to_africa?: boolean; visa_sponsorship?: boolean;
  match_score?: number;
};

const LEVEL_LABELS: Record<string, string> = {
  entry: "Entry Level",
  mid: "Mid Level",
  senior: "Senior Level",
};

export default function JobCard({
  job,
  featuredTile = false,
}: {
  job: Job;
  featuredTile?: boolean;
}) {
  const { user, loading } = useAuth();
  const [open, setOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const logoUrl = job.company_domain
    ? `https://www.google.com/s2/favicons?domain=${job.company_domain}&sz=64`
    : null;

  const techStack = job.tech_stack ?? [];
  const hasDetails = Boolean(job.description) || techStack.length > 0;
  const hasMatchScore = typeof job.match_score === "number";

  // Display only: never render "$120k – $nullk" when there is no upper bound
  const salaryLabel = job.salary_min
    ? job.salary_max
      ? `$${job.salary_min}k – $${job.salary_max}k/yr`
      : `$${job.salary_min}k+/yr`
    : salaryFromDescription(job.description);

  // Signed-out users get the "Sign in to PerchRole" popup instead of navigating.
  // The href stays on the link so the job URL remains crawlable for SEO.
  // While the session is still loading, the click is ignored so signed-in
  // users are never prompted by mistake.
  const handleViewJob = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (loading) {
      e.preventDefault();
      return;
    }
    if (!user) {
      e.preventDefault();
      setModalOpen(true);
      return;
    }
    // Signed-in click opens the listing page: count it as a view (fire-and-forget).
    trackListingEvent(job.id, "view");
  };

  const handleToggleDetails = () => {
    if (!open) trackListingEvent(job.id, "view");
    setOpen((prev) => !prev);
  };

  const handleOpenDetails = () => {
    trackListingEvent(job.id, "view");
    setDetailsOpen(true);
  };

  // Shared meta badges (age is rendered separately per layout)
  const metaBadges = (
    <>
      {job.remote_type && <Badge colorPalette="brand" variant="subtle" textTransform="capitalize">{job.remote_type}</Badge>}
      {job.open_to_africa && <Badge colorPalette="brand" variant="subtle" textTransform="none">Open to Africa</Badge>}
      {job.visa_sponsorship && <Badge colorPalette="brand" variant="outline" textTransform="none">Visa / relocation</Badge>}
      {job.level && <Badge variant="outline" textTransform="none">{LEVEL_LABELS[job.level] ?? job.level}</Badge>}
      {job.commitment && <Badge variant="outline" textTransform="none">{job.commitment}</Badge>}
      <Badge variant="outline" textTransform="capitalize">{job.source}</Badge>
    </>
  );

  const viewJobButton = (
    <Button asChild size="sm" colorPalette="brand">
      <Link
        href={`/jobs/${job.id}`}
        onClick={handleViewJob}
        aria-haspopup={!user ? "dialog" : undefined}
      >
        {user ? (
          "View Job"
        ) : (
          <>
            <LuLock style={{ marginRight: 6 }} /> Sign in to View
          </>
        )}
      </Link>
    </Button>
  );

  const cardFrame = {
    bg: job.is_featured ? "featured.bg" : "surface",
    borderRadius: "card",
    borderWidth: "1px",
    borderColor: "line",
    position: "relative" as const,
    // Hover is an outline (not border-color) so it survives the dark-mode border safety net
    outline: "1px solid",
    outlineColor: "transparent",
    outlineOffset: "-1px",
    transition: "outline-color 0.15s ease",
    _hover: { outlineColor: "brand.border" },
    // Featured edge is a ::before bar for the same reason (borders get overridden in dark)
    _before: job.is_featured
      ? {
          content: '""',
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: "3px",
          bg: "featured.edge",
          borderLeftRadius: "card",
        }
      : undefined,
  };

  // ── Featured carousel tile (compact) ─────────────────────────────────
  // header: logo + [badges | age] / title / company · location
  // middle: meta badges
  // footer (pinned): actions left, salary right
  // No fixed height: the tile sizes to its content and stretches to match
  // the tallest card in the row, so footers still line up.
  if (featuredTile) {
    return (
      <Box
        {...cardFrame}
        w="100%"
        h="100%"
        display="flex"
        flexDirection="column"
        overflow="hidden"
        p={{ base: 3, md: 4 }}
        pl={{ base: 4, md: 5 }}
      >
        {/* Header: logo beside status line, title, company · location */}
        <Flex gap={3} align="flex-start">
          {logoUrl ? (
            <Image
              src={logoUrl}
              alt={job.company_name ?? "Company logo"}
              boxSize="36px"
              p="4px"
              bg="white"
              borderWidth="1px"
              borderColor="line"
              borderRadius="field"
              flexShrink={0}
            />
          ) : (
            <Box
              aria-hidden="true"
              boxSize="36px"
              flexShrink={0}
              borderWidth="1px"
              borderColor="line"
              borderRadius="field"
              bg="surface"
            />
          )}
          <Box minW={0} flex={1}>
            <Flex align="center" justify="space-between" gap={2} mb={1} minH="20px">
              <HStack gap={2} flexWrap="wrap">
                {job.is_featured && (
                  <Badge
                    bg="featured.edge"
                    color={{ base: "brand.contrast", _dark: "brand.900" }}
                    borderRadius="full"
                    px={2.5}
                    fontWeight="600"
                    textTransform="none"
                  >
                    Featured
                  </Badge>
                )}
                {hasMatchScore && (
                  <Badge
                    bg="brand.muted"
                    color="brand.fg"
                    borderWidth="1px"
                    borderColor="brand.border"
                    borderRadius="full"
                    px={2.5}
                    fontWeight="600"
                    textTransform="none"
                  >
                    {job.match_score}% match
                  </Badge>
                )}
              </HStack>
              <Text fontSize="xs" color="muted" whiteSpace="nowrap">
                {formatPostAge(job.posted_at)}
              </Text>
            </Flex>

            {/* Internal, crawlable link: gives each job its own indexable URL */}
            <Link href={`/jobs/${job.id}`} style={{ textDecoration: "none" }}>
              <Heading
                size="md"
                fontWeight="600"
                lineHeight="1.25"
                color="text"
                lineClamp={{ base: 2, xl: 1 }}
                title={job.title}
                _hover={{ textDecoration: "underline" }}
              >
                {job.title}
              </Heading>
            </Link>
            <Text color="muted" fontSize="sm" mt={0.5} lineClamp={1}>
              <Text as="span" color="text" fontWeight="500">
                {job.company_name ?? "Company"}
              </Text>
              {" · "}
              {job.location ?? "Location unspecified"}
            </Text>
          </Box>
        </Flex>

        {/* Meta badges */}
        <HStack gap={1.5} flexWrap="wrap" mt={2.5}>
          {metaBadges}
        </HStack>

        {/* Footer pinned to the bottom: actions left, salary right */}
        <Flex mt="auto" pt={3} align="center" justify="space-between" gap={2} flexWrap="wrap">
          <HStack gap={2}>
            {viewJobButton}
            {hasDetails && (
              <Button size="sm" variant="ghost" onClick={handleOpenDetails}>
                Details
              </Button>
            )}
          </HStack>
          <Text
            fontSize="sm"
            fontWeight="600"
            color={salaryLabel ? "text" : "muted"}
            whiteSpace="nowrap"
            css={{ fontVariantNumeric: "tabular-nums" }}
          >
            {salaryLabel ?? "Salary not listed"}
          </Text>
        </Flex>

        {hasDetails && (
          <Dialog.Root
            lazyMount
            unmountOnExit
            open={detailsOpen}
            onOpenChange={(event) => setDetailsOpen(event.open)}
            placement="center"
            scrollBehavior="inside"
          >
            <Portal>
              <Dialog.Backdrop />
              <Dialog.Positioner>
                <Dialog.Content>
                  <Dialog.Header>
                    <Dialog.Title>{job.title}</Dialog.Title>
                  </Dialog.Header>
                  <Dialog.CloseTrigger asChild>
                    <CloseButton size="sm" />
                  </Dialog.CloseTrigger>
                  <Dialog.Body pb={6}>
                    {techStack.length > 0 && (
                      <Box mb={4}>
                        <Text fontSize="xs" color="muted" mb={2} fontWeight="600">Tech stack</Text>
                        <Wrap gap={2}>
                          {techStack.map((tech) => (
                            <Badge key={tech} variant="subtle" colorPalette="gray" textTransform="capitalize">
                              {tech}
                            </Badge>
                          ))}
                        </Wrap>
                      </Box>
                    )}
                    {job.description && (
                      <Text fontSize="sm" color="text" whiteSpace="pre-wrap">{job.description}</Text>
                    )}
                  </Dialog.Body>
                </Dialog.Content>
              </Dialog.Positioner>
            </Portal>
          </Dialog.Root>
        )}

        <SignInModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
      </Box>
    );
  }

  // ── Regular list card (unchanged layout) ─────────────────────────────
  return (
    <Box {...cardFrame} p={{ base: 4, md: 5 }}>
      <Flex gap={3} align="flex-start">
        {logoUrl && (
          <Image
            src={logoUrl}
            alt={job.company_name ?? "Company logo"}
            boxSize="40px"
            p="4px"
            bg="white"
            borderWidth="1px"
            borderColor="line"
            borderRadius="field"
            flexShrink={0}
            mt={1}
          />
        )}
        <Box flex={1} minW={0}>
          {(job.is_featured || hasMatchScore) && (
            <HStack gap={2} mb={2} flexWrap="wrap">
              {job.is_featured && (
                <Badge
                  bg="featured.edge"
                  color={{ base: "brand.contrast", _dark: "brand.900" }}
                  borderRadius="full"
                  px={3}
                  fontWeight="600"
                  textTransform="none"
                >
                  Featured
                </Badge>
              )}
              {hasMatchScore && (
                <Badge
                  bg="brand.muted"
                  color="brand.fg"
                  borderWidth="1px"
                  borderColor="brand.border"
                  borderRadius="full"
                  px={3}
                  fontWeight="600"
                  textTransform="none"
                >
                  {job.match_score}% match
                </Badge>
              )}
            </HStack>
          )}

          <Flex
            direction={{ base: "column", md: "row" }}
            justify="space-between"
            align="flex-start"
            gap={{ base: 1, md: 4 }}
          >
            <Box minW={0}>
              {/* Internal, crawlable link: this is what gives each job its own indexable URL */}
              <Link href={`/jobs/${job.id}`} style={{ textDecoration: "none" }}>
                <Heading
                  size="md"
                  fontWeight="600"
                  lineHeight="1.25"
                  color="text"
                  mb={1}
                  _hover={{ textDecoration: "underline" }}
                >
                  {job.title}
                </Heading>
              </Link>
              <Text color="text" fontSize="sm" fontWeight="500">
                {job.company_name ?? "Company"}
              </Text>
              <Text color="muted" fontSize="sm">
                {job.location ?? "Location unspecified"}
              </Text>
            </Box>
            <Text
              fontSize="sm"
              fontWeight="600"
              color={salaryLabel ? "text" : "muted"}
              whiteSpace="nowrap"
              css={{ fontVariantNumeric: "tabular-nums" }}
            >
              {salaryLabel ?? "Salary not listed"}
            </Text>
          </Flex>

          <HStack gap={2} mt={3} flexWrap="wrap">
            {metaBadges}
            <Text fontSize="xs" color="muted">{formatPostAge(job.posted_at)}</Text>
          </HStack>

          <HStack mt={4} gap={3}>
            {viewJobButton}
            {hasDetails && (
              <Button size="sm" variant="ghost" onClick={handleToggleDetails} aria-expanded={open}>
                Details
                <Box
                  as={LuChevronDown}
                  ml={1}
                  transform={open ? "rotate(180deg)" : "rotate(0deg)"}
                  transition="transform 0.15s ease"
                />
              </Button>
            )}
          </HStack>

          {hasDetails && (
            <Collapsible.Root open={open} lazyMount>
              <Collapsible.Content>
                <Box mt={4} pt={4} borderTopWidth="1px" borderColor="line">
                  {techStack.length > 0 && (
                    <Box mb={3}>
                      <Text fontSize="xs" color="muted" mb={1} fontWeight="600">
                        Tech stack
                      </Text>
                      <Wrap gap={2}>
                        {techStack.map((tech) => (
                          <Badge key={tech} variant="subtle" colorPalette="gray" textTransform="capitalize">
                            {tech}
                          </Badge>
                        ))}
                      </Wrap>
                    </Box>
                  )}
                  {job.description && (
                    <Text fontSize="sm" color="text" whiteSpace="pre-wrap">
                      {job.description}
                    </Text>
                  )}
                </Box>
              </Collapsible.Content>
            </Collapsible.Root>
          )}
        </Box>
      </Flex>

      <SignInModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </Box>
  );
}