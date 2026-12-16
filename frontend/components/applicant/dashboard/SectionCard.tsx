// frontend/components/applicant/dashboard/SectionCard.tsx
"use client";
import { Box, Flex, Heading, HStack, Text } from "@chakra-ui/react";
import type { ReactNode } from "react";

type Props = {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  children?: ReactNode;
};

/** The one panel style: icon chip + title, optional description and action, then content. */
export default function SectionCard({ icon, title, description, action, children }: Props) {
  return (
    <Box bg="surface" border="1px solid {colors.line}" borderRadius="card" p={{ base: 4, sm: 5 }}>
      <Flex justify="space-between" align="flex-start" gap={3} wrap="wrap">
        <HStack gap={3} minW={0} align="center">
          {icon && (
            <Flex
              boxSize="40px"
              flexShrink={0}
              align="center"
              justify="center"
              borderRadius="full"
              bg="brand.muted"
              color="brand.fg"
              border="1px solid"
              borderColor="brand.border"
              fontSize="20px"
              aria-hidden
            >
              {icon}
            </Flex>
          )}
          <Box minW={0}>
            <Heading as="h2" size="md">{title}</Heading>
            {description && <Text fontSize="sm" color="muted">{description}</Text>}
          </Box>
        </HStack>
        {action}
      </Flex>
      {children && <Box mt={4}>{children}</Box>}
    </Box>
  );
}