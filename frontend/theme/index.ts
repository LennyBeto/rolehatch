// frontend/theme/index.ts
import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react";

const config = defineConfig({
  theme: {
    // Loading UI: one slow shimmer sweep + an indeterminate top progress bar.
    // Consumers must also set _motionReduce to stop these (see components/ui/shimmer.tsx, RouteProgress.tsx).
    keyframes: {
      shimmer: {
        from: { backgroundPosition: "200% 0" },
        to: { backgroundPosition: "-200% 0" },
      },
      progressSlide: {
        "0%": { transform: "translateX(-100%)" },
        "100%": { transform: "translateX(350%)" },
      },
      // The one non-user-triggered entrance (hero). Consumers set _motionReduce: { animation: "none" }.
      riseIn: {
        from: { opacity: 0, transform: "translateY(10px)" },
        to: { opacity: 1, transform: "translateY(0)" },
      },
    },
    tokens: {
      colors: {
        // Forest green ramp. 50/500/600/700 are the original brand values.
        brand: {
          50: { value: "#E8EDEA" },
          100: { value: "#D6E4DB" },
          200: { value: "#BCD6C6" },
          300: { value: "#9CC5AE" },
          400: { value: "#6E9C84" },
          500: { value: "#2F4F3F" },
          600: { value: "#26402F" },
          700: { value: "#1D3025" },
          800: { value: "#15231B" },
          900: { value: "#0D1711" },
        },
      },
      fonts: {
        heading: { value: "var(--font-manrope), system-ui, sans-serif" },
        body: { value: "var(--font-manrope), system-ui, -apple-system, 'Segoe UI', sans-serif" },
      },
      // Shape hierarchy: pills (borderRadius="full") for chips and CTAs,
      // card for job cards and panels, field for inputs and selects.
      radii: {
        card: { value: "0.75rem" },
        field: { value: "0.5rem" },
      },
    },
    semanticTokens: {
      colors: {
        background: { value: { base: "#F6F5F1", _dark: "#0f1210" } },
        surface: { value: { base: "#FFFFFF", _dark: "#1a1e1c" } },
        text: { value: { base: "#1F2A24", _dark: "#EDEDED" } },
        // Secondary text. Replaces gray.500 / gray.600, which don't adapt to dark.
        muted: { value: { base: "#55635B", _dark: "#A3B0A8" } },
        // Hairline border color: warm gray in light, soft white hairline in dark
        line: { value: { base: "#E5E3DD", _dark: "rgba(255, 255, 255, 0.09)" } },
        // Chakra's own components (Input, Select, Table, Dialog...) read colors.border.
        // Pointing it at the same hairline replaces the old global dark-mode border override.
        border: { DEFAULT: { value: { base: "#E5E3DD", _dark: "rgba(255, 255, 255, 0.09)" } } },
        // Loading placeholders: base fill + the lighter band that sweeps across it
        skeleton: {
          base: { value: { base: "{colors.brand.50}", _dark: "rgba(156, 197, 174, 0.10)" } },
          shine: { value: { base: "#FFFFFF", _dark: "rgba(156, 197, 174, 0.18)" } },
        },
        // Forest-green band (hero ledge, footer). Text on it uses band.fg / band.muted.
        band: {
          bg: { value: { base: "{colors.brand.500}", _dark: "{colors.brand.800}" } },
          fg: { value: { base: "#F6F5F1", _dark: "#EDEDED" } },
          muted: { value: { base: "rgba(246, 245, 241, 0.72)", _dark: "rgba(237, 237, 237, 0.68)" } },
          line: { value: { base: "rgba(246, 245, 241, 0.18)", _dark: "rgba(246, 245, 241, 0.14)" } },
        },
        // Featured job card: sage tint fill plus a brand-colored left edge
        featured: {
          bg: { value: { base: "{colors.brand.50}", _dark: "rgba(156, 197, 174, 0.08)" } },
          edge: { value: { base: "{colors.brand.500}", _dark: "{colors.brand.300}" } },
        },
        brand: {
          solid: { value: "{colors.brand.500}" },
          contrast: { value: "white" },
          fg: { value: { base: "{colors.brand.700}", _dark: "{colors.brand.50}" } },
          // Was brand.50 in both modes, which made fg text invisible on it in dark
          muted: { value: { base: "{colors.brand.50}", _dark: "rgba(156, 197, 174, 0.16)" } },
          subtle: { value: { base: "{colors.brand.50}", _dark: "rgba(156, 197, 174, 0.12)" } },
          emphasized: { value: { base: "{colors.brand.100}", _dark: "rgba(156, 197, 174, 0.24)" } },
          border: { value: { base: "{colors.brand.200}", _dark: "rgba(156, 197, 174, 0.32)" } },
          focusRing: { value: { base: "{colors.brand.500}", _dark: "{colors.brand.300}" } },
        },
        // Inputs, selects and checkboxes default to the gray palette, so point its
        // focus ring at the brand green instead of Chakra's default.
        gray: {
          focusRing: { value: "{colors.brand.focusRing}" },
        },
      },
      // Low, green-tinted elevation. Use sparingly: header, dialogs, and the search card.
      shadows: {
        card: {
          value: {
            base: "0 1px 2px rgba(31, 42, 36, 0.04), 0 4px 16px rgba(31, 42, 36, 0.06)",
            _dark: "0 1px 0 rgba(255, 255, 255, 0.03)",
          },
        },
        raised: {
          value: {
            base: "0 8px 28px rgba(31, 42, 36, 0.10)",
            _dark: "0 8px 28px rgba(0, 0, 0, 0.5)",
          },
        },
      },
    },
    recipes: {
      // Visible hover / pressed feedback on every button variant, driven by palette tokens
      button: {
        base: {
          transition: "background-color 0.15s ease, border-color 0.15s ease, filter 0.15s ease",
          _motionReduce: { transition: "none" },
        },
        variants: {
          variant: {
            // Solid: light mode steps down the palette (500 -> 600 -> 700) so the label
            // stays crisp; dark mode keeps the colour and lifts brightness instead.
            solid: {
              _hover: {
                bg: "colorPalette.600",
                _dark: { bg: "colorPalette.solid", filter: "brightness(1.25)" },
              },
              _active: {
                bg: "colorPalette.700",
                _dark: { bg: "colorPalette.solid", filter: "brightness(1.4)" },
              },
            },
            // Outline: clear tint fill and a stronger border
            outline: {
              _hover: { bg: "colorPalette.emphasized", borderColor: "colorPalette.solid" },
              _active: { bg: "colorPalette.emphasized", borderColor: "colorPalette.solid" },
            },
            // Ghost: tint fill on hover
            ghost: {
              _hover: { bg: "colorPalette.emphasized" },
              _active: { bg: "colorPalette.emphasized" },
            },
          },
        },
      },
    },
  },
  globalCss: {
    "h1, h2, h3": { letterSpacing: "-0.02em", textWrap: "balance" },
    p: { textWrap: "pretty" },
  },
});

const system = createSystem(defaultConfig, config);
export default system;