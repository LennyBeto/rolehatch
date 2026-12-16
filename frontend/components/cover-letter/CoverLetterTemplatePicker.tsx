// frontend/components/cover-letter/CoverLetterTemplatePicker.tsx
import { Badge, Box, Heading, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import Link from "next/link";
import CoverLetterPreview from "./CoverLetterPreview";
import { PillButton } from "@/components/applicant/ActionCard";
import { COVER_LETTER_TEMPLATES, SAMPLE_COVER_LETTER } from "@/lib/coverLetterTemplates";

const PREVIEW_SCALE = 0.32;

export default function CoverLetterTemplatePicker() {
  return (
    <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap={6}>
      {COVER_LETTER_TEMPLATES.map((t) => (
        <Stack
          key={t.id}
          gap={3}
          bg="surface"
          border="1px solid {colors.line}"
          borderRadius="card"
          p={4}
          transition="box-shadow 0.15s ease, transform 0.15s ease"
          _hover={{ boxShadow: "card", transform: "translateY(-2px)" }}
          _focusWithin={{ borderColor: "brand.focusRing" }}
          _motionReduce={{ transition: "none", _hover: { transform: "none" } }}
        >
          <Box
            position="relative"
            height="360px"
            overflow="hidden"
            borderRadius="md"
            border="1px solid {colors.line}"
            bg="brand.subtle"
            aria-hidden="true"
          >
            <Box
              position="absolute"
              top={0}
              left="50%"
              width="794px"
              style={{
                transform: `translateX(-50%) scale(${PREVIEW_SCALE})`,
                transformOrigin: "top center",
                pointerEvents: "none",
              }}
            >
              <CoverLetterPreview data={SAMPLE_COVER_LETTER} templateId={t.id} />
            </Box>
          </Box>

          <Box>
            <Stack direction="row" align="center" justify="space-between" mb={1}>
              <Heading as="h3" size="sm" color="text">{t.name}</Heading>
              <Badge colorPalette="brand" variant="subtle">ATS-friendly</Badge>
            </Stack>
            <Text fontSize="sm" color="muted">{t.description}</Text>
          </Box>

          <PillButton asChild w="full">
            <Link href={`/applicant/cover-letter-builder?template=${t.id}`}>Use this template</Link>
          </PillButton>
        </Stack>
      ))}
    </SimpleGrid>
  );
}