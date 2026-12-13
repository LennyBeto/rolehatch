// frontend/app/applicant/cover-letter-builder/page.tsx
import { Suspense } from "react";
import { Box } from "@chakra-ui/react";
import CoverLetterBuilder from "@/components/cover-letter/CoverLetterBuilder";

export const metadata = { title: "Build Your Cover Letter — PerchRole" };

export default function CoverLetterBuilderPage() {
  return (
    <Box
      bg="background"
      backgroundImage="linear-gradient(to left in oklab, {colors.brand.100} 0%, {colors.background} 78%)"
      _dark={{ backgroundImage: "none" }}
      minH="100vh"
    >
      <Suspense fallback={<Box minH="60vh" />}>
        <CoverLetterBuilder />
      </Suspense>
    </Box>
  );
}