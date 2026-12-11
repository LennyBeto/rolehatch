// frontend/components/PricingTiers.tsx
"use client";
import { Badge, Box, Button, Heading, HStack, Icon, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import { LuCheck } from "react-icons/lu";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  FEATURE_PRICING,
  FEATURE_DAYS,
  PAYG_PLAN,
  EMPLOYER_PLANS,
  EMPLOYER_PLAN_ORDER,
  RECOMMENDED_PLAN,
  perListingLabel,
  perListingPrice,
  savingsPercent,
  type PlanFeature,
} from "@/lib/pricing";
import PlanSubscribeButton from "./PlanSubscribeButton";

type CardBg = "background" | "surface";

type TierView = {
  id: string;
  name: string;
  summary: string;
  price: string;
  cadence: string;
  unitText: string;
  /** Cost per listing relative to the pay-as-you-go price (1 = full price). */
  unitRatio: number;
  caption: string;
  features: PlanFeature[];
  recommended: boolean;
  action: ReactNode;
};

// Keyboard focus ring shared by the buttons rendered in this file
const focusRing = {
  outline: "2px solid",
  outlineColor: "brand.focusRing",
  outlineOffset: "3px",
} as const;

function buildTiers(): TierView[] {
  const payg = FEATURE_PRICING.card;

  const paygTier: TierView = {
    id: "payg",
    name: PAYG_PLAN.name,
    summary: PAYG_PLAN.summary,
    price: payg.display,
    cadence: `per posting, ${FEATURE_DAYS} days`,
    unitText: `${payg.display} per featured listing`,
    unitRatio: 1,
    caption: "Standard rate",
    features: PAYG_PLAN.features,
    recommended: false,
    action: (
      <Button
        asChild
        colorPalette="brand"
        variant="outline"
        size="md"
        w="full"
        borderRadius="full"
        _focusVisible={focusRing}
      >
        <Link href="/dashboard">Feature a listing</Link>
      </Button>
    ),
  };

  const planTiers: TierView[] = EMPLOYER_PLAN_ORDER.map((id) => {
    const plan = EMPLOYER_PLANS[id];
    const recommended = id === RECOMMENDED_PLAN;
    return {
      id,
      name: plan.name,
      summary: plan.summary,
      price: plan.display,
      cadence: `per ${plan.period}`,
      unitText: `${perListingLabel(plan)} per featured listing`,
      unitRatio: perListingPrice(plan) / payg.amount,
      caption: `Save ${savingsPercent(plan)}% compared with pay as you go`,
      features: plan.features,
      recommended,
      action: plan.live ? (
        <PlanSubscribeButton planId={id} label={`Choose ${plan.name}`} highlighted={recommended} />
      ) : (
        // Muted and dashed so it reads as unavailable, not as a weaker primary action
        <Button
          variant="outline"
          size="md"
          w="full"
          borderRadius="full"
          borderStyle="dashed"
          borderColor="line"
          color="muted"
          disabled
          _disabled={{ opacity: 1, cursor: "not-allowed" }}
        >
          Coming soon
        </Button>
      ),
    };
  });

  return [paygTier, ...planTiers];
}

function TierCard({ tier, cardBg }: { tier: TierView; cardBg: CardBg }) {
  const barWidth = `${Math.max(4, Math.round(tier.unitRatio * 100))}%`;

  return (
    <Stack
      as="section"
      aria-labelledby={`tier-${tier.id}`}
      gap={4}
      p={{ base: 4, md: 5 }}
      bg={cardBg}
      borderRadius="card"
      // Same 1px border on every card so content never shifts between tiers.
      // The recommended ring is a box-shadow, which also survives the global dark-mode border override.
      border="1px solid"
      borderColor="line"
      boxShadow={tier.recommended ? "0 0 0 1.5px {colors.brand.focusRing}" : "none"}
      textAlign="left"
      order={{ base: tier.recommended ? 0 : 1, lg: 0 }}
    >
      <Stack gap={1.5}>
        {/* Fixed height: the badge on the recommended card must not push its content down */}
        <HStack justify="space-between" align="center" h="26px">
          <Heading as="h3" id={`tier-${tier.id}`} size="md" color="text">
            {tier.name}
          </Heading>
          {tier.recommended && (
            <Badge
              bg={{ base: "brand.solid", _dark: "brand.300" }}
              color={{ base: "brand.contrast", _dark: "brand.900" }}
              borderRadius="full"
              px={2.5}
              textTransform="none"
            >
              Recommended
            </Badge>
          )}
        </HStack>
        {/* Two lines reserved on desktop so prices line up across cards */}
        <Text fontSize="sm" lineHeight="1.5" color="muted" minH={{ lg: "3em" }}>
          {tier.summary}
        </Text>
      </Stack>

      <Box>
        <Heading fontSize="2xl" color="brand.fg" lineHeight="1.1" css={{ fontVariantNumeric: "tabular-nums" }}>
          {tier.price}
        </Heading>
        <Text fontSize="sm" color="muted" mt={0.5}>{tier.cadence}</Text>
      </Box>

      <Stack gap={1.5}>
        <Text fontSize="sm" fontWeight="600" color="text">{tier.unitText}</Text>
        {/* Visual aid only: the text above and below already carries the meaning */}
        <Box aria-hidden h="5px" bg="brand.muted" borderRadius="full" overflow="hidden">
          <Box h="full" w={barWidth} bg="brand.focusRing" borderRadius="full" />
        </Box>
        <Text fontSize="xs" color="muted">{tier.caption}</Text>
      </Stack>

      <Stack
        as="ul"
        gap={2}
        flex="1"
        listStyleType="none"
        m={0}
        p={0}
        pt={4}
        borderTop="1px solid"
        borderColor="line"
      >
        {tier.features.map((f) => (
          <HStack as="li" key={f.text} align="flex-start" gap={2}>
            <Icon color="brand.fg" boxSize="14px" mt="3px" flexShrink={0}><LuCheck /></Icon>
            <Text color="text" fontSize="sm" lineHeight="1.45">
              {f.text}
              {f.soon && (
                <Badge ml={2} size="xs" colorPalette="brand" variant="subtle" borderRadius="full" verticalAlign="middle">
                  Soon
                </Badge>
              )}
            </Text>
          </HStack>
        ))}
      </Stack>

      <Box>{tier.action}</Box>
    </Stack>
  );
}

export default function PricingTiers({ cardBg = "background" }: { cardBg?: CardBg }) {
  const tiers = buildTiers();
  return (
    <SimpleGrid
      columns={{ base: 1, lg: 3 }}
      gap={{ base: 4, lg: 5 }}
      alignItems="stretch"
      maxW={{ base: "440px", lg: "960px" }}
      mx="auto"
    >
      {tiers.map((tier) => (
        <TierCard key={tier.id} tier={tier} cardBg={cardBg} />
      ))}
    </SimpleGrid>
  );
}