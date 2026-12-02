// frontend/components/CompanyLogoUploader.tsx
"use client";
import { Button, Flex, Image, Text } from "@chakra-ui/react";
import { useRef, useState } from "react";
import { toaster } from "@/components/ui/toaster";
import { uploadCompanyLogo } from "@/lib/companyLogo";

export default function CompanyLogoUploader({
  logoUrl,
  onUploaded,
}: { logoUrl: string | null; onUploaded: (url: string) => void }) {
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadCompanyLogo(file);
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(typeof body?.detail === "string" ? body.detail : "Upload failed");
      toaster.create({ title: "Logo updated", type: "success" });
      onUploaded(body.logo_url);
    } catch (e) {
      toaster.create({
        title: "Couldn't upload logo",
        description: e instanceof Error ? e.message : undefined,
        type: "error",
      });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <Flex gap={3} align="center" wrap="wrap">
      {logoUrl && (
        <Image
          src={logoUrl}
          alt="Your company logo"
          boxSize="48px"
          objectFit="contain"
          borderRadius="md"
          bg="background"
          border="1px solid"
          borderColor="line"
        />
      )}
      <Button
        type="button"
        size="sm"
        variant="outline"
        colorPalette="brand"
        loading={uploading}
        onClick={() => fileRef.current?.click()}
      >
        {logoUrl ? "Replace logo" : "Upload logo"}
      </Button>
      <Text fontSize="xs" color="fg.muted">PNG, JPG or WebP, up to 512 KB</Text>
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
    </Flex>
  );
}