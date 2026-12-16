// frontend/app/applicant/cv-templates/page.tsx
"use client";
import { Box, Button } from "@chakra-ui/react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LuArrowLeft, LuLayoutTemplate } from "react-icons/lu";
import { useAuth } from "@/lib/AuthContext";
import CVTemplatePicker from "@/components/CVTemplatePicker";
import PageHero from "@/components/applicant/PageHero";

export default function CVTemplatesPage() {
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
          icon={<LuLayoutTemplate />}
          title="CV Templates"
          description="Upload your CV, pick a template, and download a clean version that applicant tracking systems can read."
        />
        <CVTemplatePicker />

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