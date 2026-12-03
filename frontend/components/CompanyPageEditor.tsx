// frontend/components/CompanyPageEditor.tsx
"use client";
import { Box, Heading, Text, Input, Textarea, Button, Stack, Image, Flex, Link as ChakraLink } from "@chakra-ui/react";
import NextLink from "next/link";
import { useRef, useState } from "react";
import { toaster } from "@/components/ui/toaster";
import { saveCompanyPage, uploadCompanyLogo, type PlanStatus } from "@/lib/planApi";

type Page = NonNullable<PlanStatus["company_page"]>;

export default function CompanyPageEditor({ page, onSaved }: { page: Page; onSaved: () => void }) {
  const [about, setAbout] = useState(page.about ?? "");
  const [website, setWebsite] = useState(page.website ?? "");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const errorOf = async (res: Response, fallback: string) => {
    const body = await res.json().catch(() => null);
    return typeof body?.detail === "string" ? body.detail : fallback;
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await saveCompanyPage(about, website);
      if (!res.ok) throw new Error(await errorOf(res, "Enter a full web address, like https://example.com"));
      toaster.create({ title: "Company page saved", type: "success" });
      onSaved();
    } catch (e) {
      toaster.create({ title: "Couldn't save company page", description: e instanceof Error ? e.message : undefined, type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleLogo = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadCompanyLogo(file);
      if (!res.ok) throw new Error(await errorOf(res, "Upload failed"));
      toaster.create({ title: "Logo updated", type: "success" });
      onSaved();
    } catch (e) {
      toaster.create({ title: "Couldn't upload logo", description: e instanceof Error ? e.message : undefined, type: "error" });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <Box borderTop="1px solid" borderColor="border" pt={4} mt={5}>
      <Flex justify="space-between" align="center" gap={2} wrap="wrap" mb={3}>
        <Heading size="sm" color="text">Your company page</Heading>
        <ChakraLink as={NextLink} href={`/companies/${page.domain ?? page.slug}`} color="brand.fg" fontSize="sm">
          View page
        </ChakraLink>
      </Flex>

      <Stack gap={3}>
        <Flex gap={3} align="center" wrap="wrap">
          {page.logo_url && (
            <Image src={page.logo_url} alt="Your company logo" boxSize="48px" objectFit="contain"
                   borderRadius="md" bg="background" />
          )}
          <Button size="sm" variant="outline" colorPalette="brand" loading={uploading}
                  onClick={() => fileRef.current?.click()}>
            {page.logo_url ? "Replace logo" : "Upload logo"}
          </Button>
          <Text fontSize="xs" color="gray.500">PNG, JPG or WebP, up to 512 KB</Text>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden
                 onChange={(e) => handleLogo(e.target.files?.[0])} />
        </Flex>

        <Input placeholder="Website (https://...)" type="url" value={website}
               onChange={(e) => setWebsite(e.target.value)} />
        <Textarea placeholder="About your company (up to 1,200 characters)" rows={5} maxLength={1200}
                  value={about} onChange={(e) => setAbout(e.target.value)} />
        <Box><Button colorPalette="brand" size="sm" onClick={handleSave} loading={saving}>Save company page</Button></Box>
      </Stack>
    </Box>
  );
}