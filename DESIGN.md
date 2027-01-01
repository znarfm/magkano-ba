---
name: "Magkano Ba?"
description: "Philippine Compensation & Career Ledger"
colors:
  ledger-forest: "oklch(0.32 0.065 155)"
  ledger-forest-dark: "oklch(0.72 0.115 155)"
  ledger-mint-wash: "oklch(0.955 0.012 155)"
  ledger-ring: "oklch(0.45 0.08 155)"
  canvas-ivory: "oklch(0.992 0.003 106.5)"
  card-paper: "oklch(0.997 0.002 106.5)"
  ink-charcoal: "oklch(0.153 0.006 107.1)"
  stone-muted: "oklch(0.962 0.005 106.5)"
  slate-caption: "oklch(0.52 0.022 107.3)"
  hairline-rule: "oklch(0.915 0.007 106.5)"
  canvas-obsidian: "oklch(0.153 0.006 107.1)"
  card-graphite: "oklch(0.195 0.009 107.4)"
  ink-parchment: "oklch(0.965 0.004 106.5)"
  signal-destructive: "oklch(0.577 0.245 27.325)"
  chart-emerald: "oklch(0.52 0.115 155)"
  chart-olive-slate: "oklch(0.56 0.025 107.3)"
  chart-pine-deep: "oklch(0.38 0.045 155)"
typography:
  display:
    fontFamily: "Instrument Sans, Geist, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Instrument Sans, Geist, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.375
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Geist, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Geist, sans-serif"
    fontSize: "0.8rem"
    fontWeight: 500
    lineHeight: 1.35
  numeric:
    fontFamily: "Geist Mono, monospace"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4
    fontFeature: "\"tnum\" 1"
rounded:
  sm: "0.375rem"
  md: "0.5rem"
  lg: "0.625rem"
  xl: "0.875rem"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "1rem"
  lg: "1.5rem"
components:
  button-primary:
    backgroundColor: "{colors.ledger-forest}"
    textColor: "{colors.card-paper}"
    rounded: "{rounded.md}"
    padding: "0 0.625rem"
    height: "2rem"
  button-outline:
    backgroundColor: "{colors.canvas-ivory}"
    textColor: "{colors.ink-charcoal}"
    rounded: "{rounded.md}"
    padding: "0 0.625rem"
    height: "2rem"
  button-secondary:
    backgroundColor: "{colors.stone-muted}"
    textColor: "{colors.ink-charcoal}"
    rounded: "{rounded.md}"
    padding: "0 0.625rem"
    height: "2rem"
  card-default:
    backgroundColor: "{colors.card-paper}"
    textColor: "{colors.ink-charcoal}"
    rounded: "{rounded.xl}"
    padding: "1rem"
---

# Design System: Magkano Ba?

## Overview

**Creative North Star: "The Civic Ledger"**

Magkano Ba? is designed like a calm, audited financial ledger rather than a noisy analytics dashboard. Warm off-white paper surfaces (`oklch(0.992 0.003 106.5)` in light mode) and deep neutral charcoal (`oklch(0.153 0.006 107.1)` in dark mode) keep 4,000+ salary records easy to read over long comparison sessions. Color is rationed to a single restrained forest-green family (`hue 155`) that signals primary actions, active benchmarks, and key monetary callouts.

Typography separates prose, headings, and numbers cleanly: Instrument Sans anchors titles and section headings, Geist handles compact UI prose and controls, and Geist Mono with tabular numerals locks every peso amount, percentile, and tax figure into crisp vertical columns. Structure comes from hairline rules and subtle tonal shifts rather than drop shadows or decorative gradients.

**Key Characteristics:**
- Warm-neutral paper canvas in light mode and obsidian charcoal canvas in dark mode (`hue 106.5–107.4`).
- Single restrained forest-green accent family (`hue 155`) for primary actions, active indicators, and lead chart series.
- Tabular monospace figures (`Geist Mono` + `tabular-nums`) for all peso values, deltas, and counts.
- Flat tonal layering built from hairline borders (`1px`) and surface steps instead of ambient shadows.
- Responsive, measurement-matched skeleton heights preventing layout shift across desktop (`1280px`) and mobile (`390px`).

## Colors

Warm neutral paper paired with a single civic forest-green accent and minimal semantic color.

### Primary
- **Ledger Forest** (`oklch(0.32 0.065 155)` light / `oklch(0.72 0.115 155)` dark): Primary CTA buttons, active focus rings, lead monetary figures, and primary chart emphasis.
- **Ledger Mint Wash** (`oklch(0.955 0.012 155)` light / `oklch(0.255 0.025 155)` dark): Subtle accent tint for hover states, highlighted badges, and active contextual pills.
- **Ledger Ring** (`oklch(0.45 0.08 155)` light / `oklch(0.65 0.1 155)` dark): Accessible keyboard focus ring (`--ring`).

### Neutral
- **Canvas Ivory** (`oklch(0.992 0.003 106.5)`): Page background in light mode.
- **Card Paper** (`oklch(0.997 0.002 106.5)`): Elevated card and popover surface in light mode.
- **Ink Charcoal** (`oklch(0.153 0.006 107.1)`): Primary text in light mode; page background in dark mode (**Canvas Obsidian**).
- **Stone Muted** (`oklch(0.962 0.005 106.5)`): Secondary button fills, muted table headers, and card footers.
- **Slate Caption** (`oklch(0.52 0.022 107.3)` light / `oklch(0.7 0.018 106.9)` dark): Secondary labels, axis ticks, and helper captions.
- **Hairline Rule** (`oklch(0.915 0.007 106.5)` light / `oklch(1 0 0 / 10%)` dark): Structural `1px` borders and dividers.
- **Card Graphite** (`oklch(0.195 0.009 107.4)`): Card surface in dark mode.
- **Ink Parchment** (`oklch(0.965 0.004 106.5)`): Primary text in dark mode.

### Semantic & Chart Series
- **Signal Destructive** (`oklch(0.577 0.245 27.325)` light / `oklch(0.704 0.191 22.216)` dark): Validation errors, API failures, and negative warnings.
- **Chart Emerald** (`oklch(0.52 0.115 155)` light / `oklch(0.7 0.12 155)` dark): Primary series (`--chart-1`).
- **Chart Olive Slate** (`oklch(0.56 0.025 107.3)` light / `oklch(0.66 0.022 107.3)` dark): Secondary comparison series (`--chart-2`).
- **Chart Pine Deep** (`oklch(0.38 0.045 155)` light / `oklch(0.52 0.07 155)` dark): Tertiary range/spread series (`--chart-3`).

### Named Rules
**The One-Accent Rule.** Keep interactive and data-visualization emphasis inside the forest-green `hue 155` family and warm neutral slates; reserve red (`hue 27`) strictly for errors and destructive states.

**The OKLCH Parity Rule.** Maintain identical lightness hierarchy across light and dark themes using `oklch()` tokens on `:root` and `.dark` rather than hardcoded hex values in components.

## Typography

**Heading / Body / Numeric Fonts:** `Instrument Sans` (`--font-heading`), `Geist` (`--font-sans`), and `Geist Mono` (`--font-mono`), all loaded via `next/font/google` with `display: "swap"` and `latin` subset.

### Hierarchy
- **Display** (600 weight, `1.125rem`, line-height `1.25`, tracking `-0.025em`): App wordmark and top-level sheet/dialog titles.
- **Headline** (500–600 weight, `1rem`, line-height `1.375`, tracking `-0.015em`): Panel and card titles (`CardTitle`).
- **Body** (400 weight, `0.875rem`, line-height `1.5`): Descriptions, methodology notes, peer quotes, and auditor markdown responses.
- **Label** (500 weight, `0.8rem`–`0.75rem`, line-height `1.35`): Filter labels, table headers, badges, and button text.
- **Numeric** (500–700 weight, `Geist Mono`, `tabular-nums`): All peso amounts, percentiles, sample counts (`n = ...`), tax deltas, and percentages.

### Named Rules
**The Tabular Ledger Rule.** Every currency amount, percentage, rank, and table cell holding numbers must use `font-mono tabular-nums` so values never jitter or shift horizontally when filters update.

## Layout

Centered container (`max-w-7xl mx-auto px-4`) with sticky top chrome (`NavigationHeader` + optional sticky `FilterBar` with `backdrop-blur-md`). Main workspace stacks vertically with `space-y-6` (`24px`) between sections.

- **Breakpoints:** Mobile default (`< 640px`), `sm` (`640px`), `lg` (`1024px`).
- **KPI Strip:** `grid-cols-1` on mobile, 2×2 on `sm`, 4-column single row divided by hairline rules on `lg`.
- **Curves Tab:** Asymmetric 3-column grid (`lg:grid-cols-3`): `PercentileExplorer` spans 2 columns (`lg:col-span-2`), `NegotiationLift` spans 1 (`lg:col-span-1`), followed by full-width `MentorQuotesFeed`.
- **Schools, Arbitrage, Auditor, Table Tabs:** Full-width stacked cards inside `max-w-7xl`.
- **Scrollbar Stability:** `scrollbar-gutter: stable` on `html` prevents horizontal jump when switching tabs or opening sheets.

## Elevation & Depth

Flat tonal layering with hairline borders (`1px`) and surface contrast rather than heavy ambient shadows.

- **Canvas (`--background`) → Card (`--card`):** Separated by a subtle `1px` ring (`ring-1 ring-foreground/10`) or explicit flat border (`border border-border` on `Card variant="flat"`).
- **Sticky Chrome (`FilterBar`):** Translucent surface (`bg-background/95 backdrop-blur-md`) with bottom hairline (`border-b border-border`).
- **Overlays (`Popover`, `Dialog`, `Sheet`, `DropdownMenu`):** Raised slightly with `shadow-md`/`shadow-lg`/`shadow-2xl` plus `ring-1 ring-foreground/10` to separate transient layers from the flat workspace.

### Named Rules
**The Flat Ledger Rule.** Resting dashboard panels use hairline borders and tonal surface steps, never drop shadows; reserve shadows strictly for floating overlays (`Popover`, `Dialog`, `Sheet`).

## Shapes

Derived from a single base radius token `--radius: 0.625rem` (`10px`):
- **Small (`--radius-sm`, `6px`):** Compact inline badges, inner ticks, and `xs` controls.
- **Medium (`--radius-md`, `8px`):** Buttons (`rounded-lg` = `10px`, `sm` = `min(md, 12px)`), inputs, and dropdown items.
- **Large (`--radius-lg`, `10px`):** Default buttons, inputs, select triggers, and popovers.
- **Extra Large (`--radius-xl`, `14px`):** Cards, KPI strip container, skeleton placeholders, and tables.

Borders are uniform `1px` crisp hairlines (`--border`). Dividers inside cards and KPI strips use `divide-border` or `border-border/60`.

## Components

Built on `@base-ui/react` primitives styled via `cva` (`class-variance-authority`) and Tailwind v4 (`base-nova` shadcn configuration).

- **Sliding Indicator (`components/ui/sliding-indicator.tsx`):** Web Animations API pill using `left` + `width` (safe inside scrollable mobile containers) with a symmetric `420ms` `cubic-bezier(0.32, 0.72, 0, 1)` mid-flight stretch (`scaleY(0.93)`) for identical left and right droplet motion.
- **Button (`components/ui/button.tsx`):** Crisp inline-flex control with `rounded-lg`, `h-8` default (`xs: h-6`, `sm: h-7`, `lg: h-9`), horizontal padding `px-2.5`. Variants: `default` (Ledger Forest fill, hover 80% opacity), `outline` (hairline border, muted hover), `secondary` (Stone Muted fill), `ghost` (transparent hover muted), `destructive` (Signal Destructive 10% tint), `link`. Optional `mono` prop applies `font-mono tabular-nums`. Focus uses `focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`. Press feedback runs `duration-120` on `--ease-ledger` with `active:scale-[0.97]` across all buttons (including `aria-haspopup` triggers) and `active:not-aria-[haspopup]:translate-y-px` so anchored popups do not shift vertically.
- **Overlays & Disclosures (`Sheet`, `Dialog`, `Popover`, `DropdownMenu`, `Select`, `HoverCard`, `Tooltip`, `Collapsible`):** Use shared `--ease-ledger` (`cubic-bezier(0.16, 1, 0.3, 1)`) for entrances and faster `--ease-ledger-exit` (`cubic-bezier(0.4, 0, 1, 1)`) for exits. `Sheet`: `280ms`/`180ms` (backdrop `220ms`/`150ms`); `Dialog`: `200ms`/`130ms`; `Popover`/`DropdownMenu`/`Select`/`HoverCard`: `220ms`/`150ms` with `data-open` slide-in and matching `data-closed` slide-out; `Tooltip`: `140ms`/`100ms`; `Collapsible`: `200ms` height+opacity transition.
- **Reduced Motion (`app/globals.css`, `hooks/use-prefers-reduced-motion.ts`):** `@media (prefers-reduced-motion: reduce)` suppresses spatial transforms/keyframes while preserving `color, background-color, border-color, opacity` feedback at `120ms`. Recharts series (`250–300ms` ease-out) and `SlidingIndicator` disable spatial animation when reduced motion is preferred.
- **Card (`components/ui/card.tsx`):** Paper surface (`bg-card rounded-xl`) with internal spacing token `--card-spacing: 1rem` (`0.75rem` when `size="sm"`). Supports `variant="default"` (`ring-1 ring-foreground/10`) and `variant="flat"` (`border border-border`). `CardHeader` uses `@container` grid so optional `CardAction` aligns cleanly top-right.
- **KPI Summary (`components/kpi-summary.tsx`):** Single horizontal segmented ledger strip (`rounded-xl border border-border divide-border`) displaying 4 headline metrics with `Geist Mono` values and compact unit/sample labels.
- **Filter Bar (`components/filter-bar.tsx`):** Sticky translucent bar combining inline search input (`/` keyboard shortcut), primary facet selects, and a popover for secondary filters + CPI/Net Parity toggles.
- **Records Table (`components/records-table.tsx`):** High-density tabular browser with sortable headers, pagination controls, CSV export, and a slide-over `Sheet` inspector exposing raw benefits and mentor advice.
- **Offer Auditor (`components/auditor/offer-auditor.tsx`):** Two-column interactive offer evaluator combining structured profile inputs, drag/upload PDF/image support, BYOK Gemini key selector, and grounded markdown chat output.
- **Skeleton (`components/ui/skeleton.tsx`):** Rounded-xl placeholder sized strictly to measured panel heights at mobile (`390px`) and desktop (`1280px`) breakpoints.

## Do's and Don'ts

### Do:
- **Do** use `oklch()` CSS variables (`--primary`, `--background`, `--card`, `--border`, `--muted-foreground`) so light and dark themes stay balanced.
- **Do** apply `font-mono tabular-nums` on every monetary value, percentage, count, and table number.
- **Do** keep resting dashboard cards flat with `1px` hairline borders or `ring-1 ring-foreground/10`.
- **Do** derive new panel `Skeleton` heights from measured rendered heights at both `390px` and `1280px`.
- **Do** preserve `focus-visible` ring styles on all custom buttons and links.

### Don't:
- **Don't** introduce secondary neon accents, decorative gradients, or ambient shadows on resting dashboard cards.
- **Don't** hardcode hex colors in component classes when a semantic token exists in `app/globals.css`.
- **Don't** mix font families inside a numeric column or omit `tabular-nums` on updating KPI values.
- **Don't** use generic uniform heights (e.g. `h-[340px]`) for `next/dynamic` loading skeletons when panels vary from `116px` to `1396px`.
- **Don't** bypass `@base-ui/react` primitives with clickable `<div>` elements or custom modal focus traps inside non-modal `Popover` containers.
