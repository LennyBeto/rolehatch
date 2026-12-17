// frontend/components/dashboard/DashboardCard.tsx
"use client";
import { Box, Flex, Heading, Text } from "@chakra-ui/react";
import type { ReactNode } from "react";

type Props = {
  title?: string;
  description?: string;
  action?: ReactNode;
  children?: ReactNode;
};

export default function DashboardCard({ title, description, action, children }: Props) {
  return (
    <Box
      as="section"
      bg="surface"
      border="1px solid"
      borderColor="line"
      borderRadius="card"
      p={{ base: 4, md: 5 }}
      minW={0}
    >
      {(title || action) && (
        <Flex justify="space-between" align="flex-start" gap={3} wrap="wrap" mb={children ? 4 : 0}>
          <Box minW={0}>
            {title && (
              <Heading as="h2" size="sm" color="text">
                {title}
              </Heading>
            )}
            {description && (
              <Text fontSize="sm" color="muted" mt={1}>
                {description}
              </Text>
            )}
          </Box>
          {action}
        </Flex>
      )}
      {children}
    </Box>
  );
}