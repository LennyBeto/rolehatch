// frontend/components/applicant/dashboard/TabPanel.tsx
"use client";
import { Box, Stack } from "@chakra-ui/react";
import type { ReactNode } from "react";

// Existing cards carry their own bottom margin; panels own the spacing instead (one gap, set here).
const RESET_MARGIN = { "& > *": { marginBottom: "0 !important" } };

/** One tab's content. Stays mounted while inactive so cards keep their state. */
export default function TabPanel({ id, active, children }: { id: string; active: boolean; children: ReactNode }) {
  return (
    <Stack
      role="tabpanel"
      id={`panel-${id}`}
      aria-labelledby={`tab-${id}`}
      hidden={!active}
      display={active ? "flex" : "none"}
      gap={6}
      css={RESET_MARGIN}
    >
      {children}
    </Stack>
  );
}

/** Wrap a legacy card that sits inside a grid so its old bottom margin doesn't add extra space. */
export function CardSlot({ children }: { children: ReactNode }) {
  return <Box css={RESET_MARGIN}>{children}</Box>;
}