// frontend/components/MobileFilters.tsx
"use client";
import { Button, Drawer, Portal, CloseButton } from "@chakra-ui/react";
import { useState } from "react";
import { LuSlidersHorizontal } from "react-icons/lu";
import FilterSidebar from "./FilterSidebar";

export default function MobileFilters() {
  const [open, setOpen] = useState(false);

  return (
    <Drawer.Root lazyMount unmountOnExit open={open} onOpenChange={(e) => setOpen(e.open)} placement="bottom">
      <Drawer.Trigger asChild>
        <Button
          variant="outline"
          colorPalette="brand"
          w="100%"
          minH="44px"
          bg="surface"
          borderColor="brand.border"
          borderRadius="field"
        >
          <LuSlidersHorizontal /> Filters
        </Button>
      </Drawer.Trigger>
      <Portal>
        <Drawer.Backdrop />
        <Drawer.Positioner>
          <Drawer.Content bg="surface" color="text" borderTopRadius="card" maxH="85dvh">
            <Drawer.Header borderBottom="1px solid" borderColor="line">
              <Drawer.Title fontFamily="heading" fontWeight="600">Filters</Drawer.Title>
            </Drawer.Header>
            <Drawer.CloseTrigger asChild>
              <CloseButton size="sm" position="absolute" top={3} right={3} />
            </Drawer.CloseTrigger>
            <Drawer.Body py={4}>
              <FilterSidebar variant="bare" />
            </Drawer.Body>
            {/* Footer stays visible while the filters scroll */}
            <Drawer.Footer
              borderTop="1px solid"
              borderColor="line"
              pb="calc(1rem + env(safe-area-inset-bottom))"
            >
              <Button
                colorPalette="brand"
                w="100%"
                minH="44px"
                borderRadius="full"
                onClick={() => setOpen(false)}
              >
                Show results
              </Button>
            </Drawer.Footer>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  );
}