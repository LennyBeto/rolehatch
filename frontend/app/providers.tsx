// frontend/app/providers.tsx
"use client";
import { ChakraProvider } from "@chakra-ui/react";
import system from "@/theme";
import { AuthProvider } from "@/lib/AuthContext";
import { NotificationProvider } from "@/lib/NotificationContext";
import { Toaster } from "@/components/ui/toaster";
import { EmotionRegistry } from "./emotion-registry";
import { ColorModeProvider } from "@/components/ui/color-mode";
import ConsentDialog from "@/components/ConsentDialog";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <EmotionRegistry>
      <ChakraProvider value={system}>
        <ColorModeProvider>
          <AuthProvider>
            <NotificationProvider>
              {children}
              <ConsentDialog />
              <Toaster />
            </NotificationProvider>
          </AuthProvider>
        </ColorModeProvider>
      </ChakraProvider>
    </EmotionRegistry>
  );
}