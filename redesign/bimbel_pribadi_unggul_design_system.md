---
name: "Bimbel Pribadi Unggul Design System"
description: "Clean, airy, high-readability EdTech SaaS design system for Bimbel Pribadi Unggul, styled for Shadcn/ui and Base UI parity."
---

## Overview

Bimbel Pribadi Unggul is a modern private tutoring management platform in Indonesia. The interface embodies an airy, precise, and trustworthy SaaS aesthetic inspired by Linear and Vercel—prioritizing scannable metrics, crisp 1px borders, generous whitespace, and clear visual hierarchy without visual clutter or heavy background gradients.

## Colors

The palette anchors on **Primary Blue** (`#1172BA`) for primary actions and focus states, **Secondary Teal** (`#00A99D`) for progress and educational growth indicators, and **Warm Orange** (`#F79226`) used sparingly for accent badges and highlights. Surfaces use cool slate neutrals (`#F8FAFC` canvas, `#FFFFFF` cards, `#E2E8F0` hairline borders) for crisp contrast and effortless readability.

- **Primary Blue (`#1172BA`):** Primary buttons, active filter states, focus rings, and key brand accents.
- **Secondary Teal (`#00A99D`):** Progress bar gradients (paired with Primary Blue), "SD" level badges, and "Selesai" status indicators.
- **Warm Orange (`#F79226`):** Used sparingly for "SMA" level badges and subtle warm highlights.
- **Surfaces & Borders:** `#F8FAFC` page canvas, `#FFFFFF` elevated cards, and `#E2E8F0` 1px borders.

```yaml
colors:
  primary: "#1172BA"
  on-primary: "#FFFFFF"
  primary-soft: "#E9F1FF"
  on-primary-soft: "#00497C"
  secondary-teal: "#00A99D"
  on-secondary-teal: "#00201D"
  secondary-soft: "#E6F7F5"
  on-secondary-soft: "#00504A"
  warm-orange: "#F79226"
  on-warm-orange: "#2E1500"
  tertiary-soft: "#FFEEE2"
  on-tertiary-soft: "#6C3A00"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-soft: "#FFEDEA"
  on-error-soft: "#93000A"
  surface: "#F8FAFC"
  on-surface: "#0F172A"
  surface-card: "#FFFFFF"
  on-surface-card: "#0F172A"
  surface-subtle: "#F1F5F9"
  on-surface-subtle: "#475569"
  on-surface-muted: "#64748B"
  outline: "#CBD5E1"
  outline-variant: "#E2E8F0"
```

## Typography

All interface text uses **Plus Jakarta Sans** for its clean geometric clarity and approachable professionalism. Numeric metrics, session counts, timestamps, and table figures use `tabular-nums` (`tnum`) so columns and counters align cleanly.

```yaml
typography:
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.3px
  headline-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  body-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.2px
  metric-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.6px
    fontFeature: "tnum"
```

## Layout & Spacing

Desktop-first fluid container (`max-w-7xl`, 1280px) with a 12-column CSS Grid and a 4px/8px spacing rhythm. Cards use `20px`–`24px` internal padding and `24px` grid gaps so each UI block has ample breathing room.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  section: 48px
```

## Elevation & Depth

Cards, modals, and interactive containers rely on **crisp 1px `#E2E8F0` borders** (`outline-variant`) paired with subtle, low-opacity ambient shadows (`0 1px 2px rgba(15, 23, 42, 0.04)`) rather than heavy drop shadows or frosted-glass blurs. Modal overlays sit on a soft `#0F172A/40` scrim with a clean `0 20px 25px -5px rgba(15, 23, 42, 0.1)` elevation.

## Shapes

Consistent `10px`–`12px` corner radii give cards and modals a modern Shadcn/ui feel, while inputs, buttons, and chips step down to `8px` (`DEFAULT`) and `6px` (`sm`) for clean nested proportions.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 10px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and immediate—interactive hover and focus states settle within `150ms` using `ease-out`, while modal surfaces enter smoothly over `200ms`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
```

## Voice & Content Strategy

All UI copy is written in clear, natural **Indonesian** tailored for private tutoring operations ("Bimbel Pribadi Unggul").

- **Tone:** Friendly, organized, and professional—concise labels without jargon.
- **Capitalisation:** Sentence case for helper text and subtitles; Title Case for card headers, modal titles, and primary action buttons ("Simpan Jadwal", "Tambah Jadwal Sesi").
- **Numbers & Time:** 24-hour time format (`16:00 - 17:30`), Indonesian date format (`12 Des 2026`), and `tabular-nums` on all session metrics.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
