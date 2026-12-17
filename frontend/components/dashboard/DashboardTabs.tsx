// frontend/components/dashboard/DashboardTabs.tsx
"use client";
import { Badge, HStack, Tabs } from "@chakra-ui/react";
import type { ReactNode } from "react";

export type DashboardTab = {
  value: string;
  label: string;
  count?: number;
  icon?: ReactNode;
  content: ReactNode;
};

const focusStyle = {
  outline: "2px solid",
  outlineColor: "brand.focusRing",
  outlineOffset: "-2px",
};

export default function DashboardTabs({ tabs }: { tabs: DashboardTab[] }) {
  return (
    <Tabs.Root defaultValue={tabs[0]?.value} variant="line" colorPalette="brand">
      <Tabs.List
        overflowX="auto"
        overflowY="hidden"
        flexWrap="nowrap"
        borderBottom="1px solid"
        borderColor="line"
        mb={{ base: 6, md: 8 }}
        css={{ scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}
      >
        {tabs.map((tab) => (
          <Tabs.Trigger
            key={tab.value}
            value={tab.value}
            flexShrink={0}
            px={{ base: 3, md: 5 }}
            py={3}
            borderBottom="3px solid"
            borderRadius="0"
            borderColor="transparent"
            fontWeight="500"
            color="muted"
            _selected={{ color: "brand.fg", borderColor: "brand.focusRing", fontWeight: "700" }}
            _hover={{ bg: "brand.subtle", color: "brand.fg" }}
            _focusVisible={focusStyle}
          >
            <HStack gap={2}>
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.count === "number" && (
                <Badge size="xs" variant="subtle" colorPalette="brand">
                  {tab.count}
                </Badge>
              )}
            </HStack>
          </Tabs.Trigger>
        ))}
        <Tabs.Indicator display="none" />
      </Tabs.List>

      {tabs.map((tab) => (
        <Tabs.Content
          key={tab.value}
          value={tab.value}
          pt={5}
          pb={0}
          _focusVisible={focusStyle}
          _motionReduce={{ animation: "none", transition: "none" }}
        >
          {tab.content}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}