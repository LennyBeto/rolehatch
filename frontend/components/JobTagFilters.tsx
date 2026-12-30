// frontend/components/JobTagFilters.tsx
"use client";
import { Box, Button } from "@chakra-ui/react";
import { useRouter, useSearchParams } from "next/navigation";
import { LuCheck } from "react-icons/lu";

// Career stage first, then sector. Values must match backend/app/services/job_tags.py
const GROUPS = [
  [
    { label: "Graduate", value: "graduate" },
    { label: "Internship", value: "internship" },
  ],
  [
    { label: "FinTech", value: "fintech" },
    { label: "EdTech", value: "edtech" },
    { label: "HealthTech", value: "healthtech" },
  ],
];

export default function JobTagFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selected = searchParams.get("tags")?.split(",").filter(Boolean) ?? [];

  const toggle = (value: string) => {
    const next = selected.includes(value)
      ? selected.filter((v) => v !== value)
      : [...selected, value];
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page"); // any filter change invalidates the current page position
    if (next.length) params.set("tags", next.join(","));
    else params.delete("tags");
    router.push(`/?${params.toString()}#listings`, { scroll: false });
  };

  return (
    <>
      {GROUPS.map((group, index) => (
        <Box key={index} display="contents">
          {/* Divider only where the toolbar has room to stay on one line */}
          {index > 0 && (
            <Box aria-hidden="true" display={{ base: "none", xl: "block" }} w="1px" h="5" bg="line" />
          )}
          {group.map((tag) => {
            const active = selected.includes(tag.value);
            return (
              <Button
                key={tag.value}
                type="button"
                size="sm"
                minH={{ base: "40px", md: "36px" }}
                borderRadius="full"
                colorPalette="brand"
                variant={active ? "solid" : "outline"}
                bg={active ? undefined : "surface"}
                borderColor={active ? undefined : "brand.border"}
                aria-pressed={active}
                onClick={() => toggle(tag.value)}
              >
                {active && <LuCheck aria-hidden="true" />}
                {tag.label}
              </Button>
            );
          })}
        </Box>
      ))}
    </>
  );
}