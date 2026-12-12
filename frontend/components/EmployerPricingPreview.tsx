// frontend/components/EmployerPricingPreview.tsx
"use client";
import { Box, Heading, Text, HStack, Button, VisuallyHidden } from "@chakra-ui/react";
import Link from "next/link";
import { EMPLOYER_PLANS, EMPLOYER_PLAN_ORDER } from "@/lib/pricing";
import PricingTiers from "./PricingTiers";
import PlanComparison from "./PlanComparison";

const anyPlanLive = EMPLOYER_PLAN_ORDER.some((id) => EMPLOYER_PLANS[id].live);

export default function EmployerPricingPreview({
  showComparison = false,
}: {
  showComparison?: boolean;
}) {
  const intro = anyPlanLive
    ? "Posting is always free. Pay only when you want a listing seen first, one at a time or with a monthly plan."
    : "Posting is always free. Pay only when you want a listing seen first.";

  return (
    <Box
      as="section"
      // On /pricing the page itself is the cream surface and the cards sit on it in white,
      // so the section drops its own band and border.
      bg={showComparison ? "transparent" : "surface"}
      backgroundImage={showComparison ? "none" : "linear-gradient(to left in oklab, {colors.brand.100} 0%, {colors.surface} 78%)"}
      _dark={{ backgroundImage: "none" }}
      borderTop={showComparison ? "none" : "1px solid"}
      borderColor="line"
      py={{ base: 8, md: showComparison ? 4 : 12 }}
      px={4}
    >
      <Box maxW="960px" mx="auto" textAlign="center">
        {showComparison ? (
          // The page hero already says this; keep it for screen readers and the document outline
          <VisuallyHidden>
            <Heading as="h2">Reach candidates directly</Heading>
            <Text>{intro}</Text>
          </VisuallyHidden>
        ) : (
          <>
            <Heading as="h2" size="lg" fontWeight="700" color="text" mb={2}>Reach candidates directly</Heading>
            <Text color="muted" maxW="620px" mx="auto" mb={8}>{intro}</Text>
          </>
        )}

        <PricingTiers cardBg={showComparison ? "surface" : "background"} />

        <Text fontSize="sm" color="muted" textAlign="center" mt={5} mb={showComparison ? 12 : 8}>
          {anyPlanLive
            ? "Plans renew monthly. Cancel anytime and keep your perks until the end of the paid period."
            : "Monthly plans are rolling out soon. Featured listings are available now."}
        </Text>

        {showComparison && (
          <Box mb={10}>
            <PlanComparison />
          </Box>
        )}

        <HStack justify="center" gap={3} flexWrap="wrap">
          <Button asChild colorPalette="brand" size="md" borderRadius="full" px={7}>
            <Link href="/dashboard">Post a Job</Link>
          </Button>
          {!showComparison && (
            <Button asChild variant="outline" colorPalette="brand" size="md" borderRadius="full" px={7}>
              <Link href="/pricing">View Full Pricing</Link>
            </Button>
          )}
        </HStack>
      </Box>
    </Box>
  );
}