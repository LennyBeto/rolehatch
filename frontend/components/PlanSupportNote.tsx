// frontend/components/PlanSupportNote.tsx
import { Text, Link as ChakraLink } from "@chakra-ui/react";

type Props = {
  replyDays: number | null;      // business days; null = standard support (renders nothing)
  contactEmail: string | null;   // Enterprise dedicated contact; null = use Contact Support
};

export default function PlanSupportNote({ replyDays, contactEmail }: Props) {
  if (!replyDays) return null;
  const dayWord = replyDays === 1 ? "business day" : "business days";

  return (
    <Text fontSize="sm" color="fg.muted">
      {contactEmail ? (
        <>
          Dedicated account contact:{" "}
          <ChakraLink
            href={`mailto:${contactEmail}`}
            color="brand.fg"
            borderRadius="sm"
            _focusVisible={{ outline: "2px solid", outlineColor: "brand.fg", outlineOffset: "2px" }}
          >
            {contactEmail}
          </ChakraLink>
          . We reply within {replyDays} {dayWord}.
        </>
      ) : (
        <>
          Priority email support: sign in and use{" "}
          <ChakraLink
            href="/contact"
            color="brand.fg"
            borderRadius="sm"
            _focusVisible={{ outline: "2px solid", outlineColor: "brand.fg", outlineOffset: "2px" }}
          >
            Contact Support
          </ChakraLink>
          . We reply within {replyDays} {dayWord}.
        </>
      )}
    </Text>
  );
}