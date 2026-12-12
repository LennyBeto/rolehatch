// frontend/app/contact/page.tsx
"use client";
import { Box, Heading, Text, Input, Textarea, Button, Stack } from "@chakra-ui/react";
import { useState } from "react";
import { toaster } from "@/components/ui/toaster";
import { supabase } from "@/lib/supabaseClient";
import { apiUrl } from "@/lib/apiUrl";

// Shared field styling: visible border, inset background, clear hover/focus states
const fieldStyle = {
  bg: "background",
  color: "text",
  border: "1px solid",
  borderColor: "brand.border",
  borderRadius: "md",
  px: 4,
  transition: "border-color 0.15s ease, box-shadow 0.15s ease",
  _motionReduce: { transition: "none" },
  _placeholder: { color: "muted" },
  _hover: { borderColor: "brand.400" },
  _focusVisible: {
    outline: "none",
    borderColor: "brand.focusRing",
    boxShadow: "0 0 0 1px {colors.brand.focusRing}",
  },
} as const;

export default function ContactPage() {
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // Signed-in senders include their token so plan-based priority support applies.
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(apiUrl("/api/contact"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({ email, subject, message }),
      });
      if (!res.ok) throw new Error();
      const body = await res.json().catch(() => null);
      const days: number | undefined = body?.reply_business_days;
      toaster.create({
        title: "Message sent",
        description: body?.priority && days
          ? `Priority support: we'll reply within ${days} business day${days === 1 ? "" : "s"}.`
          : "We'll get back to you soon.",
        type: "success",
      });
      setEmail(""); setSubject(""); setMessage("");
    } catch {
      toaster.create({ title: "Couldn't send message", description: "Please try again.", type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box
      bg="background"
      backgroundImage="linear-gradient(to right in oklab, {colors.brand.100} 0%, {colors.background} 78%)"
      _dark={{ backgroundImage: "none" }}
      minH="100vh"
    >
        <Box maxW="600px" mx="auto" px={4} py={{ base: 8, md: 12 }}>
        <Heading size="lg" color="text" mb={1}>Contact Support</Heading>
        <Text color="muted" mb={6}>
          Questions, feedback, or issues with a listing — we read every message.
        </Text>

        <Box
          bg="surface"
          border="1px solid"
          borderColor="line"
          borderRadius="xl"
          boxShadow="0 4px 20px rgba(0,0,0,0.06)"
          p={{ base: 4, md: 6 }}
        >
          <Box as="form" onSubmit={handleSubmit}>
            <Stack gap={5}>
              <Box as="label" display="block">
                <Text fontSize="sm" fontWeight="600" color="text" mb={1.5}>Email</Text>
                <Input
                  placeholder="you@email.com"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  size="lg"
                  {...fieldStyle}
                />
              </Box>

              <Box as="label" display="block">
                <Text fontSize="sm" fontWeight="600" color="text" mb={1.5}>Subject</Text>
                <Input
                  placeholder="What is this about?"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                  size="lg"
                  {...fieldStyle}
                />
              </Box>

              <Box as="label" display="block">
                <Text fontSize="sm" fontWeight="600" color="text" mb={1.5}>Message</Text>
                <Textarea
                  placeholder="How can we help?"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={6}
                  required
                  resize="vertical"
                  py={3}
                  {...fieldStyle}
                />
              </Box>

              <Button type="submit" colorPalette="brand" size="lg" loading={submitting}>
                Send Message
              </Button>
            </Stack>
          </Box>
        </Box>
        </Box>
    </Box>
  );
}