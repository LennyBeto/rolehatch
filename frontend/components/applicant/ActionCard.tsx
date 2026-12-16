// frontend/components/applicant/ActionCard.tsx
"use client";
import { Box, Button, Flex, Heading, Text, type ButtonProps } from "@chakra-ui/react";
import type { ReactNode } from "react";

/** Outlined pill button, wide letter spacing, fills with forest green on hover. */
export function PillButton(props: ButtonProps) {
  return (
    <Button
      variant="outline"
      colorPalette="brand"
      borderRadius="full"
      size="md"
      px={8}
      fontSize="xs"
      fontWeight="600"
      letterSpacing="0.14em"
      textTransform="uppercase"
      _hover={{ bg: "brand.solid", color: "brand.contrast", borderColor: "brand.solid" }}
      {...props}
    />
  );
}

type ActionCardProps = {
  icon: ReactNode;
  title: string;
  description: string;
  meta?: ReactNode;
  children: ReactNode; // the action (PillButton)
};

/** Tonal-green header band, uppercase title, muted description, pill action. */
export default function ActionCard({ icon, title, description, meta, children }: ActionCardProps) {
  return (
    <Flex
      direction="column"
      h="full"
      bg="surface"
      border="1px solid {colors.line}"
      borderRadius="card"
      overflow="hidden"
      transition="box-shadow 0.15s ease, transform 0.15s ease"
      _hover={{ boxShadow: "card", transform: "translateY(-2px)" }}
      _motionReduce={{ transition: "none", _hover: { transform: "none" } }}
      _focusWithin={{ borderColor: "brand.focusRing" }}
    >
      <Flex
        align="center"
        justify="center"
        h={{ base: "140px", md: "168px" }}
        bg="brand.subtle"
        backgroundImage="linear-gradient(135deg in oklab, {colors.brand.800} 0%, {colors.brand.600} 54%, {colors.brand.400} 100%)"
        _dark={{ backgroundImage: "none" }}
        aria-hidden
      >
        <Flex
          boxSize={{ base: "72px", md: "80px" }}
          align="center"
          justify="center"
          borderRadius="full"
          bg="surface"
          color="brand.fg"
          border="1px solid"
          borderColor="brand.border"
          boxShadow="card"
          fontSize={{ base: "30px", md: "34px" }}
        >
          {icon}
        </Flex>
      </Flex>

      <Flex
        direction="column"
        flex="1"
        align="center"
        textAlign="center"
        gap={2}
        p={{ base: 5, md: 6 }}
      >
        <Heading
          as="h3"
          size="xs"
          color="brand.fg"
          textTransform="uppercase"
          letterSpacing="0.12em"
        >
          {title}
        </Heading>
        <Text fontSize="sm" color="muted" lineHeight="1.6" maxW="34ch">{description}</Text>
        {meta}
        <Box mt="auto" pt={4} maxW="full">{children}</Box>
      </Flex>
    </Flex>
  );
}