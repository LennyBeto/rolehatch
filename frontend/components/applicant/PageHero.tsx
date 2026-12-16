// frontend/components/applicant/PageHero.tsx
"use client";
import { Box, Flex, Heading, Text } from "@chakra-ui/react";
import type { ReactNode } from "react";

export default function PageHero({
  icon, title, description,
}: { icon: ReactNode; title: string; description: string }) {
  return (
    <Flex gap={4} align="flex-start" direction={{ base: "column", sm: "row" }} mb={8}>
      <Flex
        boxSize="52px"
        flexShrink={0}
        align="center"
        justify="center"
        borderRadius="full"
        bg="brand.muted"
        color="brand.fg"
        border="1px solid"
        borderColor="brand.border"
        fontSize="24px"
        aria-hidden
      >
        {icon}
      </Flex>
      <Box minW={0}>
        <Heading as="h1" size="lg" color="text" mb={1}>{title}</Heading>
        <Text color="muted" maxW="62ch">{description}</Text>
      </Box>
    </Flex>
  );
}