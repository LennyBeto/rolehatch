// frontend/components/SignInModal.tsx
"use client";
import { Dialog, Input, Button, Text, Portal, CloseButton } from "@chakra-ui/react";
import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { toaster } from "@/components/ui/toaster";

type Props = { isOpen: boolean; onClose: () => void };

// Pages render many of these (one per job card). Building the dialog only after its
// first open keeps that work out of page load; it then stays mounted, so the typed
// email and the "check your email" state survive closing, as before.
export default function SignInModal(props: Props) {
  const [mounted, setMounted] = useState(props.isOpen);
  if (props.isOpen && !mounted) setMounted(true);
  return mounted ? <SignInDialog {...props} /> : null;
}

function SignInDialog({ isOpen, onClose }: Props) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const handleSignIn = async () => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      const isRateLimited = error.message.toLowerCase().includes("rate limit");
      toaster.create({
        title: isRateLimited ? "Too many sign-in attempts" : "Couldn't send link",
        description: isRateLimited
          ? "You've requested too many magic links recently. Please wait a few minutes and try again."
          : error.message,
        type: "error",
      });
      return;
    }
    setSent(true);
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={(e) => !e.open && onClose()} placement="center">
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>Sign in to PerchRole</Dialog.Header>
            <Dialog.CloseTrigger asChild><CloseButton size="sm" /></Dialog.CloseTrigger>
            <Dialog.Body pb={6}>
              {sent ? (
                <Text>Check your email for a sign-in link.</Text>
              ) : (
                <>
                  <Input placeholder="you@email.com" value={email}
                    onChange={(e) => setEmail(e.target.value)} type="email" mb={3} />
                  <Button colorPalette="brand" w="full" onClick={handleSignIn}>
                    Send magic link
                  </Button>
                </>
              )}
            </Dialog.Body>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}