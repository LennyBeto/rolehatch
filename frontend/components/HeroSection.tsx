// frontend/components/HeroSection.tsx
"use client";
import {
  Box, Heading, Text, Input, Button, Flex, HStack, createListCollection,
  Select, Portal,
} from "@chakra-ui/react";
import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const CATEGORIES = createListCollection({
  items: [
    { label: "All Categories", value: "" },
    { label: "Backend", value: "backend" },
    { label: "Frontend", value: "frontend" },
    { label: "DevOps", value: "devops" },
    { label: "Data / ML", value: "data" },
    { label: "Product", value: "product" },
    { label: "Design", value: "design" },
  ],
});

// How far the search card hangs over the green band (the "perch").
const PERCH = "28px";

const riseIn = (delayMs: number) => ({
  animation: "riseIn 0.4s ease-out both",
  animationDelay: `${delayMs}ms`,
  _motionReduce: { animation: "none" },
});

// `children` renders inside the green band (page.tsx passes the quick-filter chips).
export default function HeroSection({ children, hideIntro = false }: { children?: ReactNode; hideIntro?: boolean }) {
  const router = useRouter();

  // The URL is read after mount instead of through useSearchParams(), which would
  // keep the whole hero out of the server-rendered HTML and delay first paint.
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState<string[]>([""]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    /* eslint-disable react-hooks/set-state-in-effect */
    setTitle(params.get("title") ?? "");
    setLocation(params.get("location") ?? "");
    setCategory([params.get("category") ?? ""]);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Preserve existing params (quick_filter, remote_type, salary_min, etc.)
    // instead of dropping/merging them into the free-text title — folding
    // quick_filter into title reintroduced the broad word-split matching
    // that made the quick filter chips return too many results.
    const params = new URLSearchParams(window.location.search);
    params.delete("page");

    const combinedTitle = [title, category[0]].filter(Boolean).join(" ");
    if (combinedTitle) params.set("title", combinedTitle);
    else params.delete("title");

    if (location) params.set("location", location);
    else params.delete("location");

    router.push(`/?${params.toString()}#listings`);
  };

  // Reset to the default, unfiltered job list: clear the hero inputs and
  // drop every search/filter param (title, location, quick_filter,
  // remote_type, salary_*, page) from the URL, then jump to the listings.
  const handleBrowseAll = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setTitle("");
    setLocation("");
    setCategory([""]);
    router.push("/#listings");
  };

  return (
    <Box>
      {/* Forest-tinted intro fades left to right, ending before the search card. */}
      {/* The server page can render the intro copy outside Suspense. */}
      {!hideIntro && <Box
        backgroundImage="linear-gradient(to right in oklab, {colors.brand.100} 0%, {colors.background} 78%)"
        _dark={{ backgroundImage: "none" }}
        pt={{ base: 8, md: 16 }}
        pb={{ base: 6, md: 8 }}
      >
        <Box maxW="1200px" mx="auto" px={4}>
          <Heading
            as="h1"
            fontSize="clamp(1.5rem, 4.5vw, 2.75rem)"
            lineHeight="1.08"
            fontWeight="700"
            color="text"
            maxW="24ch"
            mb={4}
          >
            Find Verified Global Tech Jobs, Sourced Directly From Employers
          </Heading>
          <Text
            color="muted"
            fontSize={{ base: "md", md: "lg" }}
            maxW="52ch"
          >
            PerchRole pulls listings straight from company career pages — no reposts,
            no stale ads. Free for job seekers, always.
          </Text>
        </Box>
      </Box>}

      {/* Search card remains on the neutral page background. */}
      <Box bg="background">
        <Box maxW="1200px" mx="auto" px={4}>
          <Box
            as="form"
            role="search"
            onSubmit={handleSearch}
            position="relative"
            zIndex={1}
            bg="surface"
            p={{ base: 3, md: 4 }}
            borderRadius="card"
            boxShadow="raised"
            border="1px solid"
            borderColor="line"
            {...riseIn(120)}
          >
            <Flex direction={{ base: "column", md: "row" }} gap={3} w="full">
              {/* flex ratios apply only in row mode (md+). In column mode they collapse the height. */}
              <Input
                placeholder="Job title or keyword"
                aria-label="Job title or keyword"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                size="lg"
                minH="48px"
                bg="background"
                borderColor="line"
                borderRadius="field"
                flex={{ base: "none", md: 2 }}
                minW={0}
                w={{ base: "full", md: "auto" }}
              />
              <Input
                placeholder="Location or Remote"
                aria-label="Location or Remote"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                size="lg"
                minH="48px"
                bg="background"
                borderColor="line"
                borderRadius="field"
                flex={{ base: "none", md: 1 }}
                minW={0}
                w={{ base: "full", md: "auto" }}
              />
              <Select.Root
                collection={CATEGORIES}
                value={category}
                onValueChange={(e) => setCategory(e.value)}
                size="lg"
                flex={{ base: "none", md: 1 }}
                minW={0}
                w={{ base: "full", md: "auto" }}
              >
                <Select.Control>
                  <Select.Trigger aria-label="Category" minH="48px" bg="background" borderColor="line" borderRadius="field">
                    <Select.ValueText placeholder="Category" />
                  </Select.Trigger>
                </Select.Control>
                <Portal>
                  <Select.Positioner>
                    <Select.Content>
                      {CATEGORIES.items.map((item) => (
                        <Select.Item key={item.value} item={item}>
                          {item.label}
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Positioner>
                </Portal>
              </Select.Root>
              <Button
                type="submit"
                colorPalette="brand"
                size="lg"
                px={8}
                minH="48px"
                borderRadius="field"
                w={{ base: "full", md: "auto" }}
                flexShrink={0}
              >
                Find Jobs
              </Button>
            </Flex>
          </Box>
        </Box>
      </Box>

      {/* Forest-green ledge: the card above overlaps its top edge by PERCH.
          Solid, full-strength green so the cream text on it always has strong contrast. */}
      <Box
        bg="band.bg"
        color="band.fg"
        mt={`-${PERCH}`}
        pt={`calc(${PERCH} + 1.5rem)`}
        pb={{ base: 7, md: 9 }}
      >
        <Box maxW="1200px" mx="auto" px={4}>
          {children}

          <HStack
            gap={3}
            flexWrap="wrap"
            mt={children ? 5 : 0}
            pt={children ? 5 : 0}
            borderTop={children ? "1px solid" : "none"}
            borderColor="band.line"
          >
            <Button
              asChild
              variant="plain"
              size={{ base: "md", md: "lg" }}
              borderRadius="full"
              px={8}
              color="band.fg"
              border="1px solid"
              borderColor="band.muted"
              _hover={{ bg: "band.line" }}
              _focusVisible={{ outline: "2px solid", outlineColor: "band.fg", outlineOffset: "2px" }}
            >
              <Link href="/post-job">Post a Job</Link>
            </Button>
            <Button
              asChild
              variant="plain"
              size={{ base: "md", md: "lg" }}
              borderRadius="full"
              px={8}
              bg="band.fg"
              color="brand.900"
              _hover={{ bg: "brand.100" }}
              _focusVisible={{ outline: "2px solid", outlineColor: "band.fg", outlineOffset: "2px" }}
            >
              <a href="/#listings" onClick={handleBrowseAll}>Browse All Jobs</a>
            </Button>
          </HStack>
        </Box>
      </Box>

    </Box>
  );
}