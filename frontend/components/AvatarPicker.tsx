// frontend/components/AvatarPicker.tsx
"use client";
import { SimpleGrid, Box, Button } from "@chakra-ui/react";
import { AVATAR_OPTIONS } from "@/lib/avatars";

export default function AvatarPicker({
  selectedId,
  onSelect,
}: {
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <SimpleGrid columns={{ base: 3, sm: 6 }} gap={3}>
      {AVATAR_OPTIONS.map((avatar) => {
        const isSelected = avatar.id === selectedId;
        return (
          <Button
            key={avatar.id}
            type="button"
            onClick={() => onSelect(avatar.id)}
            aria-label={avatar.label}
            aria-pressed={isSelected}
            title={avatar.label}
            borderRadius="full"
            border="2px solid"
            borderColor={isSelected ? "brand.focusRing" : "transparent"}
            p="2px"
            cursor="pointer"
            bg="transparent"
            transition="border-color 0.15s ease, transform 0.15s ease"
            _hover={{ borderColor: "brand.border" }}
            _focusVisible={{ outline: "2px solid", outlineColor: "brand.focusRing", outlineOffset: "2px" }}
            _motionReduce={{ transition: "none" }}
          >
            <Box borderRadius="full" overflow="hidden" boxSize="56px">
              {avatar.Svg}
            </Box>
          </Button>
        );
      })}
    </SimpleGrid>
  );
}