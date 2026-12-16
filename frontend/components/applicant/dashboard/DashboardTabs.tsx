// frontend/components/applicant/dashboard/DashboardTabs.tsx
"use client";
import { Box, Button, HStack } from "@chakra-ui/react";
import { useRef, type KeyboardEvent, type ReactNode } from "react";

export type TabDef<T extends string> = { key: T; label: string; icon: ReactNode };

type Props<T extends string> = {
  tabs: readonly TabDef<T>[];
  active: T;
  onChange: (key: T) => void;
  label: string;
};

/** Underline tabs with roving focus: Left / Right / Home / End move between tabs. */
export default function DashboardTabs<T extends string>({ tabs, active, onChange, label }: Props<T>) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const index = tabs.findIndex((t) => t.key === active);
    let next = -1;
    if (e.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    const key = tabs[next].key;
    onChange(key);
    refs.current[key]?.focus();
  };

  return (
    <Box borderBottom="1px solid {colors.line}" mb={{ base: 6, md: 8 }}>
      <HStack
        role="tablist"
        aria-label={label}
        onKeyDown={handleKeyDown}
        gap={{ base: 0, md: 4 }}
        justify={{ base: "flex-start", md: "center" }}
        overflowX="auto"
        overflowY="hidden"
      >
        {tabs.map((tab) => {
          const selected = tab.key === active;
          return (
            <Button
              key={tab.key}
              id={`tab-${tab.key}`}
              ref={(el) => {
                refs.current[tab.key] = el;
              }}
              role="tab"
              aria-selected={selected}
              aria-controls={`panel-${tab.key}`}
              tabIndex={selected ? 0 : -1}
              variant="ghost"
              colorPalette="brand"
              size="md"
              borderRadius="0"
              px={{ base: 3, md: 5 }}
              flexShrink={0}
              borderBottom="3px solid"
              borderColor={selected ? "brand.focusRing" : "transparent"}
              color={selected ? "brand.fg" : "muted"}
              fontWeight={selected ? "700" : "500"}
              _hover={{ bg: "brand.subtle", color: "brand.fg" }}
              _focusVisible={{ outline: "2px solid", outlineColor: "brand.focusRing", outlineOffset: "-2px" }}
              onClick={() => onChange(tab.key)}
            >
              {tab.icon}
              {tab.label}
            </Button>
          );
        })}
      </HStack>
    </Box>
  );
}