// frontend/components/FilterSidebar.tsx
"use client";
import {
  Box, Heading, CheckboxGroup, Checkbox, VStack, Slider, Text, Wrap,
} from "@chakra-ui/react";
import { useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";

const REMOTE_TYPES = [
  { label: "Remote", value: "remote" },
  { label: "Hybrid", value: "hybrid" },
  { label: "Onsite", value: "onsite" },
  { label: "Field", value: "field" },
];

// values must match the lowercase keywords stored in jobs.tech_stack (pipeline.TECH_KEYWORDS)
const LANGUAGES = [
  { label: "Python", value: "python" },
  { label: "JavaScript", value: "javascript" },
  { label: "TypeScript", value: "typescript" },
  { label: "Java", value: "java" },
  { label: "Go", value: "golang" },
  { label: "Rust", value: "rust" },
  { label: "C#", value: "c#" },
  { label: "Ruby", value: "ruby" },
  { label: "PHP", value: "php" },
  { label: "Swift", value: "swift" },
  { label: "Kotlin", value: "kotlin" },
  { label: "SQL", value: "sql" },
];

const SALARY_MIN = 0;
const SALARY_MAX = 300; // slider ceiling; at max the upper bound means "$300k+" (no cap)

// Shared checkbox look: brand fill when checked (sage in dark mode), and a 1px outline
// when unchecked so the box stays visible in dark mode.
const checkboxControlProps = {
  outline: "1px solid",
  outlineColor: "brand.border",
  outlineOffset: "-1px",
  _checked: {
    bg: { base: "brand.solid", _dark: "brand.300" },
    color: { base: "brand.contrast", _dark: "brand.900" },
  },
} as const;

function Section({ title, first = false, children }: { title: string; first?: boolean; children: ReactNode }) {
  return (
    <Box
      pt={first ? 0 : 5}
      mt={first ? 0 : 5}
      borderTop={first ? undefined : "1px solid"}
      borderColor="line"
    >
      <Heading as="h2" size="sm" fontWeight="600" color="text" mb={3}>{title}</Heading>
      {children}
    </Box>
  );
}

// variant="bare" drops the card chrome so the sidebar can sit inside the mobile drawer.
export default function FilterSidebar({ variant = "card" }: { variant?: "card" | "bare" } = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const selectedRemoteTypes = searchParams.get("remote_type")?.split(",").map((v) => v.trim().toLowerCase()).filter(Boolean) ?? [];
  // "languages" is canonical; "language" is read only so older bookmarked URLs still hydrate the checkboxes
  const selectedLanguages = (searchParams.get("languages") ?? searchParams.get("language"))
    ?.split(",").map((v) => v.trim().toLowerCase()).filter(Boolean) ?? [];
  const includeUnlisted = searchParams.get("hide_unlisted") !== "1";
  // Param names match the API (/api/jobs/search) so they can be forwarded as-is
  const openToAfrica = searchParams.get("open_to_africa") === "1";
  const visaSponsorship = searchParams.get("visa_sponsorship") === "1";

  // URL is the source of truth once a change is committed.
  const urlMin = Number(searchParams.get("salary_min") ?? SALARY_MIN);
  const urlMax = Number(searchParams.get("salary_max") ?? SALARY_MAX);
  const urlKey = `${urlMin}-${urlMax}`;

  // While dragging, the thumbs follow local state so they never lag or snap back.
  // The draft is tied to the URL it started from, so back/forward or chip
  // changes discard it automatically.
  const [draft, setDraft] = useState<{ base: string; value: number[] } | null>(null);
  const shown = draft && draft.base === urlKey ? draft.value : [urlMin, urlMax];

  const updateParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page"); // any filter change invalidates the current page position
    if ("languages" in updates) params.delete("language"); // drop legacy param so it can't keep filtering
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") params.delete(key);
      else params.set(key, value);
    }
    // Land on the results, not the header/hero
    router.push(`/?${params.toString()}#listings`);
  };

  const handleRemoteTypeChange = (values: string[]) => {
    const normalized = values.map((value) => value.trim().toLowerCase()).filter(Boolean);
    updateParams({ remote_type: normalized.length ? normalized.join(",") : null });
  };

  const handleLanguageChange = (values: string[]) => {
    const normalized = values.map((value) => value.trim().toLowerCase()).filter(Boolean);
    updateParams({ languages: normalized.length ? normalized.join(",") : null });
  };

  // Fires once, when the user releases a thumb — one search per gesture.
  const commitSalary = (value: number[]) => {
    updateParams({
      salary_min: value[0] > SALARY_MIN ? String(value[0]) : null,
      salary_max: value[1] < SALARY_MAX ? String(value[1]) : null,
    });
  };

  const maxLabel = shown[1] >= SALARY_MAX ? `$${SALARY_MAX}k+` : `$${shown[1]}k`;

  const chrome =
    variant === "card"
      ? { bg: "surface", p: 4, borderRadius: "card", borderWidth: "1px", borderColor: "line" }
      : {};

  return (
    <Box {...chrome}>
      <Section title="Environment" first>
        <CheckboxGroup
          colorPalette="brand"
          value={selectedRemoteTypes}
          onValueChange={handleRemoteTypeChange}
        >
          <VStack gap={2} align="stretch">
            {REMOTE_TYPES.map((type) => (
              <Checkbox.Root key={type.value} value={type.value}>
                <Checkbox.HiddenInput />
                <Checkbox.Control {...checkboxControlProps} />
                <Checkbox.Label fontSize="sm">{type.label}</Checkbox.Label>
              </Checkbox.Root>
            ))}
          </VStack>
        </CheckboxGroup>
      </Section>

      <Section title="Region & visa">
        <VStack gap={2} mb={2} align="stretch">
          <Checkbox.Root
            colorPalette="brand"
            checked={openToAfrica}
            onCheckedChange={(e) => updateParams({ open_to_africa: e.checked === true ? "1" : null })}
          >
            <Checkbox.HiddenInput />
            <Checkbox.Control {...checkboxControlProps} />
            <Checkbox.Label fontSize="sm">Open to Africa</Checkbox.Label>
          </Checkbox.Root>
          <Checkbox.Root
            colorPalette="brand"
            checked={visaSponsorship}
            onCheckedChange={(e) => updateParams({ visa_sponsorship: e.checked === true ? "1" : null })}
          >
            <Checkbox.HiddenInput />
            <Checkbox.Control {...checkboxControlProps} />
            <Checkbox.Label fontSize="sm">Visa sponsorship / relocation</Checkbox.Label>
          </Checkbox.Root>
        </VStack>
        <Text fontSize="xs" color="muted">
          Detected from each listing&apos;s location and description. Confirm with the employer.
        </Text>
      </Section>

      <Section title="Languages">
        <CheckboxGroup
          colorPalette="brand"
          value={selectedLanguages}
          onValueChange={handleLanguageChange}
        >
          <Wrap gap={3}>
            {LANGUAGES.map((lang) => (
              <Checkbox.Root key={lang.value} value={lang.value}>
                <Checkbox.HiddenInput />
                <Checkbox.Control {...checkboxControlProps} />
                <Checkbox.Label fontSize="sm">{lang.label}</Checkbox.Label>
              </Checkbox.Root>
            ))}
          </Wrap>
        </CheckboxGroup>
      </Section>

      <Section title="Salary ($k/yr)">
        <Slider.Root
          colorPalette="brand"
          min={SALARY_MIN}
          max={SALARY_MAX}
          step={10}
          minStepsBetweenThumbs={1}
          value={shown}
          aria-label={["Minimum salary", "Maximum salary"]}
          onValueChange={(e) => setDraft({ base: urlKey, value: e.value })}
          onValueChangeEnd={(e) => commitSalary(e.value)}
          mb={2}
        >
          <Slider.Control>
            <Slider.Track bg="brand.emphasized">
              <Slider.Range bg={{ base: "brand.solid", _dark: "brand.300" }} />
            </Slider.Track>
            {[0, 1].map((i) => (
              <Slider.Thumb
                key={i}
                index={i}
                boxSize="22px"
                borderWidth="0"
                bg={{ base: "brand.solid", _dark: "brand.300" }}
                outline="3px solid"
                outlineColor="surface"
              >
                <Slider.HiddenInput />
              </Slider.Thumb>
            ))}
          </Slider.Control>
        </Slider.Root>
        <Text fontSize="sm" color="muted" mb={3} css={{ fontVariantNumeric: "tabular-nums" }}>
          ${shown[0]}k – {maxLabel}
        </Text>

        <Checkbox.Root
          colorPalette="brand"
          checked={includeUnlisted}
          onCheckedChange={(e) => updateParams({ hide_unlisted: e.checked ? null : "1" })}
        >
          <Checkbox.HiddenInput />
          <Checkbox.Control {...checkboxControlProps} />
          <Checkbox.Label fontSize="sm">Include jobs without a listed salary</Checkbox.Label>
        </Checkbox.Root>
      </Section>
    </Box>
  );
}