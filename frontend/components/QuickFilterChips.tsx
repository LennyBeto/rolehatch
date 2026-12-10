// frontend/components/QuickFilterChips.tsx
"use client";
import { Flex, Button } from "@chakra-ui/react";
import { useRouter, useSearchParams } from "next/navigation";

const CHIPS = [
  { label: "AI/ML", type: "title", value: "artificial intelligence|machine learning" },
  { label: "Backend", type: "title", value: "backend" },
  { label: "Frontend", type: "title", value: "frontend" },
  { label: "UI/UX", type: "title", value: "ui/ux|user experience" },
  { label: "Full-Stack", type: "title", value: "full-stack" },
  { label: "DevOps", type: "title", value: "devops" },
  { label: "SRE", type: "title", value: "site reliability|sre" },
  { label: "Data Analytics", type: "title", value: "data analytics|data analyst" },
  { label: "Data Science", type: "title", value: "data science|data scientist" },
  { label: "Product Manager", type: "title", value: "product manager|pm" },
  { label: "Cybersecurity", type: "title", value: "cybersecurity|security" },
];

export default function QuickFilterChips() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const isActive = (type: string, value: string) => {
    const current = searchParams.get(type === "title" ? "quick_filter" : type) ?? searchParams.get("title") ?? "";
    const normalizedCurrent = current.toLowerCase();
    const normalizedValue = value.toLowerCase();

    if (normalizedCurrent.includes(normalizedValue)) return true;

    const synonyms: Record<string, string[]> = {
      "artificial intelligence|machine learning": ["artificial intelligence", "machine learning", "ai", "ml", "artificial intelligence engineer", "machine learning engineer"],
      "ui/ux|user experience": ["ux", "ui/ux", "user experience", "design", "product designer", "interaction designer"],
      "site reliability|sre": ["site reliability", "sre", "reliability engineer", "platform engineer"],
      "data analytics|data analyst": ["data analytics", "data analyst", "analytics", "analysis"],
      "data science|data scientist": ["data science", "data scientist", "scientist"],
      "product manager|pm": ["product manager", "pm"],
      "cybersecurity|security": ["security", "cybersecurity", "information security", "security engineer"],
    };

    return (synonyms[normalizedValue] ?? []).some((term) => normalizedCurrent.includes(term));
  };

  const toggleChip = (type: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    const active = isActive(type, value);

    if (type === "remote_type") {
      const current = params.get("remote_type")?.split(",").filter(Boolean) ?? [];
      const next = active
        ? current.filter((v) => v.toLowerCase() !== value.toLowerCase())
        : [...current, value];
      if (next.length) params.set("remote_type", next.join(","));
      else params.delete("remote_type");
    } else {
      if (active) params.delete("quick_filter");
      else params.set("quick_filter", value);
    }

    // Jump straight to the results instead of the top of the page
    router.push(`/?${params.toString()}#listings`);
  };

  // Lives on the forest-green band: light-on-green pills. Phones get one scrollable row
  // with snap and a right-edge fade; md+ wraps. The small padding keeps focus rings from
  // being clipped by the scroll container.
  return (
    <Flex
      role="group"
      aria-label="Quick filters"
      gap={2}
      flexWrap={{ base: "nowrap", md: "wrap" }}
      overflowX={{ base: "auto", md: "visible" }}
      scrollSnapType="x proximity"
      p={1}
      m={-1}
      css={{
        scrollbarWidth: "none",
        "&::-webkit-scrollbar": { display: "none" },
        "@media (max-width: 47.99em)": {
          maskImage: "linear-gradient(to right, black calc(100% - 28px), transparent)",
        },
      }}
    >
      {CHIPS.map((chip) => {
        const active = isActive(chip.type, chip.value);
        return (
          <Button
            key={chip.label}
            variant="plain"
            size="sm"
            borderRadius="full"
            fontWeight="500"
            flexShrink={0}
            scrollSnapAlign="start"
            border="1px solid"
            borderColor={active ? "band.fg" : "band.muted"}
            bg={active ? "band.fg" : "transparent"}
            color={active ? "brand.900" : "band.fg"}
            _hover={{ bg: active ? "brand.100" : "band.line" }}
            _focusVisible={{ outline: "2px solid", outlineColor: "band.fg", outlineOffset: "1px" }}
            aria-pressed={active}
            onClick={() => toggleChip(chip.type, chip.value)}
          >
            {chip.label}
          </Button>
        );
      })}
    </Flex>
  );
}