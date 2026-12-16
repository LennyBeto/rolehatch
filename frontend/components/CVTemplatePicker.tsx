// frontend/components/CVTemplatePicker.tsx
"use client";
import { Box, Heading, Text, Stack, SimpleGrid, Input, Textarea, Button, HStack, Badge, Image, Flex } from "@chakra-ui/react";
import { useEffect, useMemo, useState } from "react";
import { LuCheck } from "react-icons/lu";
import { toaster } from "@/components/ui/toaster";
import { fetchTemplates, parseCV, renderCV, type CVData, type CVEntry, type CVTemplate } from "@/lib/cvApi";
import { SAMPLE_CV } from "@/lib/sampleCV";
import { cvReadiness } from "@/lib/cvReadiness";
import { useDocDownload } from "@/lib/useDocDownload"; // NEW (docs paywall)
import { saveBlob } from "@/lib/docActions"; // NEW (docs paywall)
import CVPreview from "./CVPreview";

// ── Section text <-> CVData adapters ──────────────────────────────────
// Entry format: detail lines first, then "- bullet" lines. Entries are separated by a blank line.
const BULLET_RE = /^[-•*]\s+/;

function entriesToText(entries: CVEntry[] = []): string {
  return entries
    .map((e) => [...(e.lines ?? []), ...(e.bullets ?? []).map((b) => `- ${b}`)].join("\n"))
    .join("\n\n");
}

function textToEntries(text: string): CVEntry[] {
  return text
    .split(/\n\s*\n/)
    .map((block) => block.split("\n").map((l) => l.trim()).filter(Boolean))
    .filter((rows) => rows.length > 0)
    .map((rows) => ({
      lines: rows.filter((r) => !BULLET_RE.test(r)),
      bullets: rows.filter((r) => BULLET_RE.test(r)).map((r) => r.replace(BULLET_RE, "").trim()).filter(Boolean),
    }));
}

const skillsToText = (skills: string[] = []) => skills.join(", ");
const textToSkills = (text: string) => text.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);

// ── The three editable sections, adapted per selected template ────────
type SectionKey = "experience" | "education" | "skills";
const SECTION_KEYS: SectionKey[] = ["experience", "education", "skills"];

const SECTION_META: Record<SectionKey, { fallbackLabel: string; help: string; placeholder: string; rows: number }> = {
  experience: {
    fallbackLabel: "Work Experience",
    help: "One role per block, separated by a blank line. Put the title, company and dates on the first lines, then one “- bullet” per line.",
    placeholder:
      "Software Engineer | Company Name\nJan 2022 – Present\n- Achievement with a measurable result\n- Another achievement\n\nJunior Developer | Previous Company\n2019 – 2021\n- Achievement",
    rows: 10,
  },
  education: {
    fallbackLabel: "Education",
    help: "One entry per block, separated by a blank line. Degree, school and dates on separate lines; optional “- bullet” for honours.",
    placeholder: "BSc Computer Science\nUniversity Name\n2015 – 2019",
    rows: 5,
  },
  skills: {
    fallbackLabel: "Skills",
    help: "Separate skills with commas or new lines.",
    placeholder: "Python, SQL, Project Management, Communication",
    rows: 3,
  },
};

// Numbered step chip + title (visual only)
function StepHeading({ step, title }: { step: number; title: string }) {
  return (
    <HStack gap={3} mb={3}>
      <Flex
        boxSize="28px"
        flexShrink={0}
        align="center"
        justify="center"
        borderRadius="full"
        bg="brand.solid"
        color="brand.contrast"
        fontSize="sm"
        fontWeight="700"
        aria-hidden
      >
        {step}
      </Flex>
      <Heading as="h2" size="sm">{title}</Heading>
    </HStack>
  );
}

export default function CVTemplatePicker() {
  const [templates, setTemplates] = useState<CVTemplate[]>([]);
  const [selected, setSelected] = useState("classic");
  const [source, setSource] = useState<"pdf" | "gdoc">("pdf");
  const [file, setFile] = useState<File | null>(null);
  const [docUrl, setDocUrl] = useState("");
  const [cv, setCv] = useState<CVData | null>(null);
  const [parsing, setParsing] = useState(false);

  // NEW (docs paywall): 1 free download, then $3.99 unlocks 3 more CVs (and 3 cover letters)
  const { run, paywall, working, remaining } = useDocDownload("cv");

  // Raw text for the section boxes — kept separately so blank lines and trailing
  // newlines survive while typing (they'd be lost round-tripping through structured data).
  const [sectionText, setSectionText] = useState<Record<SectionKey, string>>({
    experience: "",
    education: "",
    skills: "",
  });

  useEffect(() => {
    fetchTemplates()
      .then(setTemplates)
      .catch(() => toaster.create({ title: "Couldn't load templates", type: "error" }));
  }, []);

  // Replace the whole CV (parse result or sample) and refresh the section textboxes.
  const loadCv = (next: CVData) => {
    setCv(next);
    setSectionText({
      experience: entriesToText(next.experience),
      education: entriesToText(next.education),
      skills: skillsToText(next.skills),
    });
  };

  const update = (patch: Partial<CVData>) => setCv((prev) => (prev ? { ...prev, ...patch } : prev));
  const template = templates.find((t) => t.id === selected);
  const readiness = useMemo(() => (cv ? cvReadiness(cv) : null), [cv]); // live: updates as the applicant edits

  // Sections this template actually renders, in the template's own order.
  // Falls back to all three if the template's order doesn't mention them.
  const visibleSections = useMemo<SectionKey[]>(() => {
    if (!template) return SECTION_KEYS;
    const ordered = template.order.filter((k): k is SectionKey => (SECTION_KEYS as string[]).includes(k));
    return ordered.length > 0 ? ordered : SECTION_KEYS;
  }, [template]);

  const handleSectionChange = (key: SectionKey, value: string) => {
    setSectionText((prev) => ({ ...prev, [key]: value }));
    if (key === "skills") update({ skills: textToSkills(value) });
    else update({ [key]: textToEntries(value) });
  };

  const handleParse = async () => {
    if (source === "pdf" && !file) return toaster.create({ title: "Choose a PDF first", type: "info" });
    if (source === "gdoc" && !docUrl.trim()) return toaster.create({ title: "Paste a Google Docs link", type: "info" });
    setParsing(true);
    try {
      const result = await parseCV(source === "pdf" ? { file: file! } : { googleDocUrl: docUrl.trim() });
      loadCv(result.cv);
    } catch (err) {
      toaster.create({ title: "Couldn't read your CV", description: err instanceof Error ? err.message : undefined, type: "error" });
    } finally {
      setParsing(false);
    }
  };

  // CHANGED (docs paywall): spends one CV download first, renders and saves the PDF only once that
  // succeeds, then returns the applicant to the dashboard. A failed render refunds the download;
  // locked -> paywall dialog.
  const handleDownload = () => {
    if (!cv) return;
    const filename = `${(cv.name || "cv").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${selected}.pdf`;
    return run(
      async (authorized) => {
        await authorized; // never render or hand over the PDF before the download is paid for
        const blob = await renderCV(selected, cv);
        saveBlob(blob, filename);
      },
      "CV downloaded",
      "Couldn't generate PDF"
    );
  };

  return (
    <>
      <Stack gap={8}>
        {/* Example CV */}
        <Box bg="surface" p={5} borderRadius="card" border="1px solid {colors.line}">
          <Heading size="sm" mb={1}>Example of an ATS-ready CV</Heading>
          <Text fontSize="sm" color="muted" mb={3}>
            Single column, standard headings, plain bullets and right-aligned dates. Every template below follows this structure.
          </Text>
          <Image
            src="/samples/cv-sample.jpg"
            alt="Example ATS-friendly CV for John Smith"
            w="full" maxW="420px" border="1px solid {colors.line}" borderRadius="md"
          />
          <Button
            mt={3}
            size="sm"
            variant="outline"
            colorPalette="brand"
            borderRadius="full"
            px={5}
            onClick={() => loadCv({ ...SAMPLE_CV })}
          >
            Try the templates with this sample
          </Button>
        </Box>

        {/* Step 1 — import */}
        <Box bg="surface" p={5} borderRadius="card" border="1px solid {colors.line}">
          <StepHeading step={1} title="Import your CV" />
          <HStack mb={3}>
            <Button size="sm" colorPalette="brand" borderRadius="full" px={5} variant={source === "pdf" ? "solid" : "outline"} onClick={() => setSource("pdf")}>PDF</Button>
            <Button size="sm" colorPalette="brand" borderRadius="full" px={5} variant={source === "gdoc" ? "solid" : "outline"} onClick={() => setSource("gdoc")}>Google Doc</Button>
          </HStack>
          {source === "pdf" ? (
            <Input type="file" accept="application/pdf,.pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          ) : (
            <>
              <Input placeholder="https://docs.google.com/document/d/..." value={docUrl} onChange={(e) => setDocUrl(e.target.value)} />
              <Text fontSize="xs" color="muted" mt={1}>Sharing must be set to “Anyone with the link can view”.</Text>
            </>
          )}
          <Button mt={4} colorPalette="brand" borderRadius="full" px={6} loading={parsing} onClick={handleParse}>Parse CV</Button>
        </Box>

        {/* Step 2 — template (always visible, each card previews the example CV) */}
        <Box>
          <StepHeading step={2} title="Choose an ATS-friendly template" />
          <Text fontSize="sm" color="muted" mb={3}>Previews show the example CV; your own details are applied once imported.</Text>
          <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap={4} role="radiogroup" aria-label="CV templates">
            {templates.map((t) => {
              const isSelected = selected === t.id;
              return (
                <Box
                  key={t.id} role="radio" aria-checked={isSelected} tabIndex={0}
                  onClick={() => setSelected(t.id)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSelected(t.id)}
                  cursor="pointer" p={4} borderRadius="card"
                  bg={isSelected ? "brand.subtle" : "surface"}
                  border="2px solid" borderColor={isSelected ? "brand.focusRing" : "line"}
                  transition="box-shadow 0.15s ease, border-color 0.15s ease"
                  _hover={{ boxShadow: "card" }}
                  _focusVisible={{ outline: "2px solid", outlineColor: "brand.focusRing", outlineOffset: "2px" }}
                  _motionReduce={{ transition: "none" }}
                >
                  <HStack justify="space-between" mb={1}>
                    <Text fontWeight="600">{t.name}</Text>
                    <HStack gap={2}>
                      {isSelected && (
                        <Flex
                          boxSize="20px"
                          align="center"
                          justify="center"
                          borderRadius="full"
                          bg="brand.solid"
                          color="brand.contrast"
                          fontSize="12px"
                          aria-hidden
                        >
                          <LuCheck />
                        </Flex>
                      )}
                      <Badge colorPalette="brand" variant="subtle">ATS-safe</Badge>
                    </HStack>
                  </HStack>
                  <Text fontSize="sm" color="muted" mb={3}>{t.description}</Text>
                  <Box display="flex" justifyContent="center" pointerEvents="none">
                    <CVPreview cv={SAMPLE_CV} template={t} scale={0.3} />
                  </Box>
                </Box>
              );
            })}
          </SimpleGrid>
        </Box>

        {/* Step 3 — review + preview */}
        {cv && template && readiness && (
          <SimpleGrid columns={{ base: 1, lg: 2 }} gap={6}>
            <Stack gap={3}>
              <StepHeading step={3} title="Review and complete your details" />
              <Box bg="surface" p={4} borderRadius="card" border="1px solid {colors.line}">
                <HStack justify="space-between" mb={2}>
                  <Text fontWeight="600">CV readiness</Text>
                  <Badge colorPalette={readiness.score >= 95 ? "brand" : "orange"} variant="solid">{readiness.score}%</Badge>
                </HStack>
                {readiness.checks.map((c) => (
                  <Text key={c.label} fontSize="sm" color={c.passed ? "brand.fg" : "orange.600"}>
                    {c.passed ? "✓" : "!"} {c.passed ? c.label : c.hint}
                  </Text>
                ))}
              </Box>
              <Input placeholder="Full name" value={cv.name} onChange={(e) => update({ name: e.target.value })} />
              <Input placeholder="Email" value={cv.email} onChange={(e) => update({ email: e.target.value })} />
              <Input placeholder="Phone" value={cv.phone} onChange={(e) => update({ phone: e.target.value })} />
              <Input placeholder="Location" value={cv.location} onChange={(e) => update({ location: e.target.value })} />
              <Textarea rows={5} placeholder="Professional summary (30–50 words)" value={cv.summary} onChange={(e) => update({ summary: e.target.value })} />

              {/* Template-aware section boxes: order and headings come from the selected template */}
              {visibleSections.map((key) => {
                const meta = SECTION_META[key];
                return (
                  <Box key={key}>
                    <Text fontWeight="600" fontSize="sm" mb={1}>{template.labels?.[key] || meta.fallbackLabel}</Text>
                    <Text fontSize="xs" color="muted" mb={1}>{meta.help}</Text>
                    <Textarea
                      rows={meta.rows}
                      placeholder={meta.placeholder}
                      value={sectionText[key]}
                      onChange={(e) => handleSectionChange(key, e.target.value)}
                    />
                  </Box>
                );
              })}

              {remaining !== null && (
                <Text fontSize="xs" color="muted">
                  {remaining} CV download{remaining === 1 ? "" : "s"} left
                </Text>
              )}
              <Button colorPalette="brand" size="lg" borderRadius="full" loading={working} onClick={handleDownload}>Download PDF</Button>
            </Stack>
            <Box overflowX="auto">
              <Text fontSize="xs" color="muted" mb={1}>Preview (page 1) — {template.name}</Text>
              <CVPreview cv={cv} template={template} scale={0.62} />
            </Box>
          </SimpleGrid>
        )}
      </Stack>

      {paywall}
    </>
  );
}