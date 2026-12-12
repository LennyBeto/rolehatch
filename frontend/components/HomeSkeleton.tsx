// frontend/components/HomeSkeleton.tsx
"use client";
import { Box, Flex } from "@chakra-ui/react";
import Shimmer from "@/components/ui/shimmer";
import JobListSkeleton from "./JobListSkeleton";

const CHIP_WIDTHS = [64, 78, 84, 62, 92, 70, 100, 76];

// Must match HeroSection's PERCH so the skeleton and the real page line up
const PERCH = "28px";

// Mirrors the real home layout: left-aligned hero, search card perched on the
// green band (chips + buttons inside it), logo ribbon, then sidebar + list.
export default function HomeSkeleton() {
  return (
    <Box bg="background">
      {/* Forest-tinted intro, matching the live hero and ending before search. */}
      <Box
        backgroundImage="linear-gradient(to right in oklab, {colors.brand.100} 0%, {colors.background} 78%)"
        _dark={{ backgroundImage: "none" }}
        pt={{ base: 8, md: 16 }}
        pb={{ base: 6, md: 8 }}
      >
        <Box maxW="1200px" mx="auto" px={4}>
          <Flex direction="column" align="flex-start" gap={3}>
            <Shimmer h={{ base: "26px", md: "40px" }} w={{ base: "92%", md: "560px" }} maxW="100%" />
            <Shimmer h={{ base: "26px", md: "40px" }} w={{ base: "64%", md: "360px" }} maxW="100%" />
            <Shimmer h="16px" w={{ base: "85%", md: "440px" }} maxW="100%" mt={2} />
          </Flex>
        </Box>
      </Box>

      {/* Search card remains on the neutral page background. */}
      <Box bg="background">
        <Box maxW="1200px" mx="auto" px={4}>
          <Box
            position="relative"
            zIndex={1}
            bg="surface"
            p={{ base: 3, md: 4 }}
            borderRadius="card"
            boxShadow="raised"
            border="1px solid"
            borderColor="line"
          >
            <Flex direction={{ base: "column", md: "row" }} gap={3}>
              <Shimmer h="48px" flex={{ base: "none", md: 2 }} />
              <Shimmer h="48px" flex={{ base: "none", md: 1 }} />
              <Shimmer h="48px" flex={{ base: "none", md: 1 }} />
              <Shimmer h="48px" w={{ base: "100%", md: "132px" }} />
            </Flex>
          </Box>
        </Box>
      </Box>

      {/* Forest-green ledge: chips row, then the two CTA pills */}
      <Box bg="band.bg" mt={`-${PERCH}`} pt={`calc(${PERCH} + 1.5rem)`} pb={{ base: 7, md: 9 }}>
        <Box maxW="1200px" mx="auto" px={4}>
          <Flex gap={2} overflow="hidden">
            {CHIP_WIDTHS.map((w, i) => (
              <Shimmer key={i} h="32px" w={`${w}px`} flexShrink={0} borderRadius="full" opacity={0.3} />
            ))}
          </Flex>
          <Flex gap={3} mt={5} pt={5} borderTop="1px solid" borderColor="band.line" wrap="wrap">
            <Shimmer h="44px" w="140px" borderRadius="full" opacity={0.3} />
            <Shimmer h="44px" w="170px" borderRadius="full" opacity={0.3} />
          </Flex>
        </Box>
      </Box>

      {/* Logo ribbon strip */}
      <Box bg="surface" borderTop="1px solid" borderBottom="1px solid" borderColor="line" py={6}>
        <Flex justify="center" gap={6} px={4} overflow="hidden">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Shimmer key={i} h="32px" w="32px" flexShrink={0} borderRadius="full" />
          ))}
        </Flex>
      </Box>

      <Flex maxW="1200px" mx="auto" gap={6} px={4} pt={6} pb={10}>
        <Box
          w="280px"
          flexShrink={0}
          display={{ base: "none", md: "block" }}
          bg="surface"
          p={4}
          borderRadius="card"
          border="1px solid"
          borderColor="line"
        >
          <Shimmer h="18px" w="110px" mb={4} />
          {[0, 1, 2, 3].map((i) => (
            <Shimmer key={i} h="16px" w={`${60 + i * 8}px`} mb={3} />
          ))}
          <Shimmer h="18px" w="90px" mt={6} mb={4} />
          <Shimmer h="8px" w="100%" borderRadius="full" />
        </Box>
        <Box flex="1" minW={0}>
          {/* Mirrors the mobile-only filters button */}
          <Box display={{ base: "block", md: "none" }} mb={4}>
            <Shimmer h="44px" w="100%" />
          </Box>
          <JobListSkeleton />
        </Box>
      </Flex>
    </Box>
  );
}