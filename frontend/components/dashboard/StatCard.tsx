// frontend/components/dashboard/StatCard.tsx
"use client";
import { Box, Text } from "@chakra-ui/react";

type Props = { label: string; value: string | number; hint?: string };

export default function StatCard({ label, value, hint }: Props) {
  return (
    <Box
      bg="surface"
      border="1px solid"
      borderColor="line"
      borderRadius="card"
      p={{ base: 4, md: 5 }}
      minW={0}
    >
      <Text fontSize="sm" color="muted">
        {label}
      </Text>
      <Text
        mt={1}
        fontSize={{ base: "2xl", md: "3xl" }}
        fontWeight="700"
        lineHeight="1.1"
        color="brand.fg"
        fontVariantNumeric="tabular-nums"
      >
        {value}
      </Text>
      {hint && (
        <Text fontSize="xs" color="muted" mt={1}>
          {hint}
        </Text>
      )}
    </Box>
  );
}