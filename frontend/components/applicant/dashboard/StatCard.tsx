// frontend/components/applicant/dashboard/StatCard.tsx
"use client";
import { Box, chakra, HStack, SimpleGrid, Text, type SimpleGridProps } from "@chakra-ui/react";
import type { ReactNode } from "react";

type StatCardProps = {
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
  onClick?: () => void; // makes the card a button
  active?: boolean; // pressed state (filter cards)
};

export function StatCard({ icon, label, value, hint, onClick, active }: StatCardProps) {
  const body = (
    <>
      <HStack gap={1.5} color="muted" fontSize="xs" mb={1}>
        <Box as="span" display="inline-flex" aria-hidden>{icon}</Box>
        <Text as="span">{label}</Text>
      </HStack>
      <Text fontSize={{ base: "lg", sm: "xl" }} fontWeight="700" color="text" lineHeight="1.2" overflowWrap="anywhere">
        {value}
      </Text>
      {hint && <Text fontSize="xs" color="muted" mt={0.5}>{hint}</Text>}
    </>
  );

  const frame = {
    bg: active ? "brand.subtle" : "surface",
    border: "1px solid",
    borderColor: active ? "brand.focusRing" : "line",
    borderRadius: "card",
    p: { base: 3, sm: 4 },
    textAlign: "left" as const,
    w: "full",
    minW: 0,
  };

  if (!onClick) return <Box {...frame}>{body}</Box>;

  return (
    <chakra.button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      {...frame}
      cursor="pointer"
      transition="box-shadow 0.15s ease, border-color 0.15s ease"
      _hover={{ boxShadow: "card", borderColor: active ? "brand.focusRing" : "brand.border" }}
      _focusVisible={{ outline: "2px solid", outlineColor: "brand.focusRing", outlineOffset: "2px" }}
      _motionReduce={{ transition: "none" }}
    >
      {body}
    </chakra.button>
  );
}

/** 2 columns on phones, 4 from md up (override for 3-up filter rows). */
export function StatGrid({ children, columns }: { children: ReactNode; columns?: SimpleGridProps["columns"] }) {
  return (
    <SimpleGrid columns={columns ?? { base: 2, md: 4 }} gap={{ base: 3, md: 4 }}>
      {children}
    </SimpleGrid>
  );
}