// frontend/components/Footer.tsx
"use client";
import { Box, SimpleGrid, Stack, Heading, Link as ChakraLink, Text, HStack } from "@chakra-ui/react";
import NextLink from "next/link";

const POPULAR_SEARCHES = [
  { label: "Backend Jobs", href: "/?title=backend" },
  { label: "Frontend Jobs", href: "/?title=frontend" },
  { label: "Python Jobs", href: "/?title=python" },
  { label: "Remote Jobs", href: "/?remote_type=remote" },
  { label: "DevOps Jobs", href: "/?title=devops" },
  { label: "Data Science Jobs", href: "/?title=data%20scientist" },
];

const COMPANY_LINKS = [
  { label: "About", href: "/company" },
  { label: "Blog", href: "/blog" },
  { label: "Post a Job", href: "/dashboard" },
  { label: "Pricing", href: "/pricing" },
  { label: "FAQs", href: "/faq" },
];

const LEGAL_LINKS = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Cookie Policy", href: "/cookies" },
  { label: "Terms of Service", href: "/terms" },
  { label: "Contact Support", href: "/contact" },
];

function FooterColumn({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <Stack as="nav" aria-label={title} gap={0.5}>
      <Heading as="h2" size="sm" fontWeight="600" color="band.fg" mb={2}>
        {title}
      </Heading>
      {links.map((link) => (
        <ChakraLink
          key={link.href}
          as={NextLink}
          href={link.href}
          fontSize="sm"
          color="band.muted"
          display="flex"
          alignItems="center"
          minH={{ base: "44px", md: "32px" }}
          textDecoration="none"
          _hover={{ color: "band.fg", textDecoration: "underline" }}
          // The default green ring would vanish on the green band, so use cream
          _focusVisible={{
            outline: "2px solid",
            outlineColor: "band.fg",
            outlineOffset: "2px",
            borderRadius: "sm",
          }}
        >
          {link.label}
        </ChakraLink>
      ))}
    </Stack>
  );
}

export default function Footer() {
  return (
    <Box
      as="footer"
      bg="band.bg"
      color="band.fg"
      mt={12}
      pt={10}
      pb="calc(2.5rem + env(safe-area-inset-bottom))"
      px={4}
    >
      <SimpleGrid columns={{ base: 1, md: 3 }} gap={{ base: 6, md: 8 }} maxW="1200px" mx="auto">
        <FooterColumn title="Popular Searches" links={POPULAR_SEARCHES} />
        <FooterColumn title="Company" links={COMPANY_LINKS} />
        <FooterColumn title="Legal" links={LEGAL_LINKS} />
      </SimpleGrid>

      <HStack
        justify={{ base: "flex-start", md: "center" }}
        mt={8}
        pt={6}
        borderTop="1px solid"
        borderColor="band.line"
        maxW="1200px"
        mx="auto"
      >
        <Text fontSize="xs" color="band.muted" suppressHydrationWarning>
          © {new Date().getFullYear()} PerchRole. All rights reserved.
        </Text>
      </HStack>
    </Box>
  );
}