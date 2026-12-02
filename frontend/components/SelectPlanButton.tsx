// frontend/components/SelectPlanButton.tsx
"use client";
import { Button } from "@chakra-ui/react";
import { useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { toaster } from "@/components/ui/toaster";
import { startPlanCheckout } from "@/lib/planApi";
import SignInModal from "./SignInModal";

export default function SelectPlanButton({
  plan = "growth",
  label = "Choose Growth",
}: { plan?: string; label?: string }) {
  const { user } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    if (!user) return setModalOpen(true);
    setLoading(true);
    try {
      const res = await startPlanCheckout(plan);
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(typeof body?.detail === "string" ? body.detail : "Couldn't start checkout");
      window.location.href = body.checkout_url;
    } catch (err) {
      toaster.create({
        title: "Couldn't start checkout",
        description: err instanceof Error ? err.message : "Please try again.",
        type: "error",
      });
      setLoading(false);
    }
  };

  return (
    <>
      <Button colorPalette="brand" size="lg" w="full" onClick={handleClick} loading={loading}>
        {label}
      </Button>
      <SignInModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
}