// frontend/components/SearchBar.tsx
"use client";
import { Box, Input, Flex, Button } from "@chakra-ui/react";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function SearchBar() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("title") ?? "");
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    const quickFilter = searchParams.get("quick_filter");
    params.delete("page");
    const combinedQuery = [query, quickFilter].filter(Boolean).join(" ");
    if (combinedQuery) params.set("title", combinedQuery);
    else params.delete("title");
    router.push(`/?${params.toString()}`);
  };

  return (
    <Box bg="surface" borderBottom="1px solid" borderColor="line" py={5}>
      <form onSubmit={handleSearch} role="search">
        <Flex
          direction={{ base: "column", sm: "row" }}
          maxW="700px"
          mx="auto"
          px={4}
          gap={3}
          w="full"
        >
          {/* Focus ring comes from the theme (gray.focusRing -> brand green) */}
          <Input
            placeholder="Job title or keyword"
            aria-label="Job title or keyword"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            bg="background"
            borderColor="line"
            borderRadius="field"
            size="lg"
            w="full"
            minW={0}
          />
          <Button
            type="submit"
            colorPalette="brand"
            size="lg"
            px={8}
            borderRadius="field"
            w={{ base: "full", sm: "auto" }}
            flexShrink={0}
          >
            Search Jobs
          </Button>
        </Flex>
      </form>
    </Box>
  );
}