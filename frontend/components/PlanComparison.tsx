// frontend/components/PlanComparison.tsx
"use client";
import { Fragment } from "react";
import { Box, Heading, Text, Table, Icon, Badge } from "@chakra-ui/react";
import { LuCheck } from "react-icons/lu";
import {
  EMPLOYER_PLANS,
  EMPLOYER_PLAN_ORDER,
  FEATURE_PRICING,
  RECOMMENDED_PLAN,
  buildComparison,
  type ComparisonCell,
} from "@/lib/pricing";

const SECTIONS = buildComparison();

const COLUMNS = [
  { key: "payg", name: "Pay as you go", price: FEATURE_PRICING.card.display, note: "per listing", recommended: false },
  ...EMPLOYER_PLAN_ORDER.map((id) => ({
    key: id,
    name: EMPLOYER_PLANS[id].name,
    price: EMPLOYER_PLANS[id].display,
    note: "per month",
    recommended: id === RECOMMENDED_PLAN,
  })),
];

// The recommended plan's tint runs down its whole column, echoing the ring on its card
const tint = (recommended: boolean) => (recommended ? "brand.subtle" : "surface");

function CellValue({ value }: { value: ComparisonCell }) {
  if (value === true) {
    return (
      <Icon color="brand.fg" boxSize="16px" role="img" aria-label="Included"><LuCheck /></Icon>
    );
  }
  if (value === false) {
    return <Text as="span" color="fg.muted" opacity={0.6} role="img" aria-label="Not included">—</Text>;
  }
  return (
    <Text as="span" fontSize="sm" color="text" css={{ fontVariantNumeric: "tabular-nums" }}>
      {value}
    </Text>
  );
}

export default function PlanComparison() {
  return (
    <Box textAlign="left">
      <Heading as="h3" size="md" color="text" mb={4} textAlign="center">Compare plans</Heading>

      {/* Scrolls sideways on narrow screens; the first column stays pinned */}
      <Box
        overflowX="auto"
        border="1px solid"
        borderColor="line"
        borderRadius="lg"
        bg="surface"
        role="region"
        aria-label="Plan comparison, scrollable"
        tabIndex={0}
        _focusVisible={{ outline: "2px solid", outlineColor: "brand.focusRing", outlineOffset: "2px" }}
      >
        <Table.Root size="sm" minW="620px">
          <Table.Header>
            <Table.Row bg="surface">
              <Table.ColumnHeader
                position="sticky"
                left={0}
                zIndex={1}
                bg="surface"
                minW="180px"
                borderColor="line"
                verticalAlign="bottom"
              >
                <Text as="span" fontSize="xs" fontWeight="500" color="fg.muted">What&apos;s included</Text>
              </Table.ColumnHeader>
              {COLUMNS.map((col) => (
                <Table.ColumnHeader
                  key={col.key}
                  textAlign="center"
                  bg={tint(col.recommended)}
                  borderColor="line"
                  boxShadow={col.recommended ? "inset 0 2px 0 {colors.brand.focusRing}" : "none"}
                  py={3}
                >
                  <Text fontSize="sm" fontWeight="600" color="text">{col.name}</Text>
                  <Text
                    fontSize="md"
                    fontWeight="700"
                    color="brand.fg"
                    lineHeight="1.3"
                    css={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {col.price}
                  </Text>
                  <Text fontSize="xs" fontWeight="400" color="fg.muted">{col.note}</Text>
                </Table.ColumnHeader>
              ))}
            </Table.Row>
          </Table.Header>

          <Table.Body>
            {SECTIONS.map((section) => (
              <Fragment key={section.title}>
                {/* Quiet subhead: no full-width bar, so the recommended tint stays unbroken */}
                <Table.Row bg="surface">
                  <Table.Cell
                    position="sticky"
                    left={0}
                    zIndex={1}
                    bg="surface"
                    pt={5}
                    pb={1.5}
                    fontSize="xs"
                    fontWeight="600"
                    color="fg.muted"
                    borderColor="transparent"
                  >
                    {section.title}
                  </Table.Cell>
                  {COLUMNS.map((col) => (
                    <Table.Cell key={col.key} bg={tint(col.recommended)} borderColor="transparent" />
                  ))}
                </Table.Row>

                {section.rows.map((row) => (
                  <Table.Row key={row.label} bg="surface">
                    <Table.Cell
                      position="sticky"
                      left={0}
                      zIndex={1}
                      bg="surface"
                      py={2.5}
                      fontSize="sm"
                      color="text"
                      borderColor="line"
                    >
                      {row.label}
                      {row.soon && (
                        <Badge
                          ml={2}
                          size="xs"
                          colorPalette="brand"
                          variant="subtle"
                          borderRadius="full"
                          verticalAlign="middle"
                        >
                          Soon
                        </Badge>
                      )}
                    </Table.Cell>
                    {row.cells.map((cell, i) => (
                      <Table.Cell
                        key={COLUMNS[i].key}
                        textAlign="center"
                        py={2.5}
                        bg={tint(COLUMNS[i].recommended)}
                        borderColor="line"
                      >
                        <CellValue value={cell} />
                      </Table.Cell>
                    ))}
                  </Table.Row>
                ))}
              </Fragment>
            ))}
          </Table.Body>
        </Table.Root>
      </Box>

      <Text fontSize="xs" lineHeight="1.6" color="fg.muted" mt={3}>
        Reply times are targets on business days, not guarantees. Refreshes apply to listings posted
        directly on PerchRole. Enterprise featured listings and refreshes are fair-use capped; contact
        us if you need more.
      </Text>
    </Box>
  );
}