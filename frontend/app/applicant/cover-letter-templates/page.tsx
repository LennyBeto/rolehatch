// frontend/app/applicant/cover-letter-templates/page.tsx
"use client";
import { Box, Button } from "@chakra-ui/react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LuArrowLeft, LuMail } from "react-icons/lu";
import { useAuth } from "@/lib/AuthContext";
import CoverLetterTemplatePicker from "@/components/cover-letter/CoverLetterTemplatePicker";
import PageHero from "@/components/applicant/PageHero";

export default function CoverLetterTemplatesPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/");
  }, [loading, user, router]);

  if (loading || !user) return null;

  return (
    <Box
      bg="background"
      backgroundImage="linear-gradient(to left in oklab, {colors.brand.100} 0%, {colors.background} 78%)"
      _dark={{ backgroundImage: "none" }}
      minH="100vh"
    >
      <Box maxW="1100px" mx="auto" px={4} py={12}>
        <PageHero
          icon={<LuMail />}
          title="Cover Letter Templates"
          description="Pick a template, fill in your details, and download a clean cover letter that applicant tracking systems can read. Every layout is single-column, text-only, and uses standard fonts."
        />
        <CoverLetterTemplatePicker />

        <Box mt={10} pt={6} borderTop="1px solid {colors.line}">
          <Button asChild variant="outline" colorPalette="brand" size="md">
            <Link href="/applicant/dashboard">
              <LuArrowLeft /> Back to Dashboard
            </Link>
          </Button>
        </Box>
      </Box>
    </Box>
  );
}