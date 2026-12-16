// frontend/components/applicant/dashboard/DocumentsPanel.tsx
"use client";
import { HStack, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import { LuCheck, LuDownload, LuFileText, LuLayoutTemplate, LuMail, LuUser } from "react-icons/lu";
import CVBuilderCard from "@/components/CVBuilderCard";
import CoverLetterBuilderCard from "@/components/CoverLetterBuilderCard";
import SectionCard from "./SectionCard";
import { StatCard, StatGrid } from "./StatCard";

const TIPS = [
  "Single column layout with standard section headings.",
  "Plain bullets and one consistent date format.",
  "Export as PDF so the text stays real and selectable for ATS parsers.",
];

export default function DocumentsPanel({ profileReady }: { profileReady: boolean }) {
  return (
    <>
      <StatGrid>
        <StatCard icon={<LuLayoutTemplate />} label="CV templates" value="3" hint="ATS-friendly" />
        <StatCard icon={<LuMail />} label="Cover letters" value="3" hint="ATS-friendly" />
        <StatCard
          icon={<LuUser />}
          label="Prefill"
          value={profileReady ? "Ready" : "Add profile"}
          hint="Name and expertise"
        />
        <StatCard icon={<LuDownload />} label="Export" value="PDF" hint="Selectable text" />
      </StatGrid>

      <SimpleGrid columns={{ base: 1, md: 2 }} gap={6}>
        <CVBuilderCard />
        <CoverLetterBuilderCard />
      </SimpleGrid>

      <SectionCard
        icon={<LuFileText />}
        title="What makes a document ATS-ready"
        description="Every template follows these rules."
      >
        <Stack gap={2}>
          {TIPS.map((tip) => (
            <HStack key={tip} align="flex-start" gap={2}>
              <Text as="span" color="brand.focusRing" mt={0.5} aria-hidden><LuCheck /></Text>
              <Text fontSize="sm">{tip}</Text>
            </HStack>
          ))}
        </Stack>
      </SectionCard>
    </>
  );
}