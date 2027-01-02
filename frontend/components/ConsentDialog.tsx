// frontend/components/ConsentDialog.tsx
"use client";
import {
  Box, Button, Checkbox, Dialog, Flex, Link as ChakraLink, Portal, Stack,
} from "@chakra-ui/react";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LuArrowUpRight } from "react-icons/lu";
import { useAuth } from "@/lib/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import Logo from "./Logo";

// Bump this date whenever the policies change materially to re-prompt everyone.
const CONSENT_VERSION = "2026-12-18";
const LEGAL_PATHS = ["/privacy", "/terms", "/cookies"];

const POLICIES = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Cookie Policy", href: "/cookies" },
  { label: "Terms of Service", href: "/terms" },
];

const focusRing = {
  outline: "2px solid",
  outlineColor: "brand.focusRing",
  outlineOffset: "2px",
};

export default function ConsentDialog() {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [checked, setChecked] = useState(false);

  const userId = user?.id;
  const storageKey = userId ? `perchrole:consent:${CONSENT_VERSION}:${userId}` : null;
  const onLegalPage = LEGAL_PATHS.some((p) => pathname?.startsWith(p));

  useEffect(() => {
    if (loading || !storageKey || onLegalPage) {
      setOpen(false);
      return;
    }
    try {
      setOpen(!window.localStorage.getItem(storageKey));
    } catch {
      setOpen(true);
    }
  }, [loading, storageKey, onLegalPage]);

  const handleAccept = () => {
    if (!checked || !storageKey) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ version: CONSENT_VERSION, acceptedAt: new Date().toISOString() })
      );
    } catch {
      /* storage unavailable: still let the user continue this session */
    }
    setOpen(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setOpen(false);
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={() => {}}
      role="alertdialog"
      closeOnEscape={false}
      closeOnInteractOutside={false}
      motionPreset="slide-in-bottom"
      lazyMount
      unmountOnExit
    >
      <Portal>
        <Dialog.Backdrop _motionReduce={{ animation: "none" }} />
        <Dialog.Positioner
          alignItems="flex-end"
          justifyContent={{ base: "center", md: "flex-end" }}
          p={{ base: 3, md: 6 }}
          css={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
        >
          <Dialog.Content
            m={0}
            w="full"
            maxW={{ base: "100%", md: "380px" }}
            bg="surface"
            color="text"
            border="1px solid"
            borderColor="line"
            borderRadius="card"
            boxShadow="raised"
            _motionReduce={{ animation: "none", transition: "none" }}
          >
            <Dialog.Body p={5}>
              <Flex align="center" gap={2.5} mb={2}>
                <Logo size={28} />
                <Dialog.Title fontSize="md" fontWeight="600" color="text">
                  One quick step
                </Dialog.Title>
              </Flex>
              <Dialog.Description fontSize="sm" color="muted" mb={3}>
                Please review our policies to continue using PerchRole.
              </Dialog.Description>

              <Stack as="ul" listStyleType="none" m={0} p={0} gap={0} mb={3}>
                {POLICIES.map((policy) => (
                  <Box as="li" key={policy.href} borderTop="1px solid" borderColor="line">
                    <ChakraLink
                      asChild
                      display="flex"
                      alignItems="center"
                      justifyContent="space-between"
                      minH="11"
                      px={1}
                      fontSize="sm"
                      fontWeight="500"
                      color="brand.fg"
                      textDecoration="none"
                      _hover={{ textDecoration: "underline" }}
                      _focusVisible={focusRing}
                    >
                      <NextLink href={policy.href} target="_blank" rel="noopener noreferrer">
                        {policy.label}
                        <LuArrowUpRight aria-hidden="true" />
                      </NextLink>
                    </ChakraLink>
                  </Box>
                ))}
              </Stack>

              <Checkbox.Root
                colorPalette="brand"
                checked={checked}
                onCheckedChange={(e) => setChecked(e.checked === true)}
                alignItems="flex-start"
                mb={4}
              >
                <Checkbox.HiddenInput />
                <Checkbox.Control _focusVisible={focusRing} />
                <Checkbox.Label fontSize="sm" lineHeight="1.4">
                  I have read and agree to the Privacy Policy, Cookie Policy and Terms of Service.
                </Checkbox.Label>
              </Checkbox.Root>

              <Stack gap={2}>
                <Button
                  colorPalette="brand"
                  w="full"
                  disabled={!checked}
                  onClick={handleAccept}
                  _focusVisible={focusRing}
                >
                  Agree and continue
                </Button>
                <Button
                  variant="ghost"
                  colorPalette="brand"
                  size="sm"
                  w="full"
                  onClick={handleSignOut}
                  _focusVisible={focusRing}
                >
                  Sign out instead
                </Button>
              </Stack>
            </Dialog.Body>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}