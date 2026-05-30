---
name: Digital Asset Exchange
colors:
  surface: '#0b1326'
  surface-dim: '#0b1326'
  surface-bright: '#31394d'
  surface-container-lowest: '#060e20'
  surface-container-low: '#131b2e'
  surface-container: '#171f33'
  surface-container-high: '#222a3d'
  surface-container-highest: '#2d3449'
  on-surface: '#dae2fd'
  on-surface-variant: '#c2c6d6'
  inverse-surface: '#dae2fd'
  inverse-on-surface: '#283044'
  outline: '#8c909f'
  outline-variant: '#424754'
  surface-tint: '#adc6ff'
  primary: '#adc6ff'
  on-primary: '#002e6a'
  primary-container: '#4d8eff'
  on-primary-container: '#00285d'
  inverse-primary: '#005ac2'
  secondary: '#4edea3'
  on-secondary: '#003824'
  secondary-container: '#00a572'
  on-secondary-container: '#00311f'
  tertiary: '#ffb3ad'
  on-tertiary: '#68000a'
  tertiary-container: '#ff5451'
  on-tertiary-container: '#5c0008'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#d8e2ff'
  primary-fixed-dim: '#adc6ff'
  on-primary-fixed: '#001a42'
  on-primary-fixed-variant: '#004395'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#ffdad7'
  tertiary-fixed-dim: '#ffb3ad'
  on-tertiary-fixed: '#410004'
  on-tertiary-fixed-variant: '#930013'
  background: '#0b1326'
  on-background: '#dae2fd'
  surface-variant: '#2d3449'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-mono:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0.05em
  countdown-lg:
    fontFamily: JetBrains Mono
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 32px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
  container-max: 1440px
  gutter: 24px
---

## Brand & Style

This design system is engineered for a high-stakes, real-time auction environment. The brand personality is **precise, authoritative, and high-performance**. It prioritizes trust and speed, ensuring users feel secure while navigating fast-paced bidding wars.

The visual style is **Modern Corporate with a High-Tech edge**. By leveraging a deep, saturated dark mode, we minimize eye strain during long sessions and allow high-value assets to visually "pop" against the background. Elements of **Minimalism** are combined with **Glassmorphism** to create a sense of depth and sophistication without distracting from the data-heavy nature of the platform.

## Colors

The palette is built on a foundation of **Deep Navy (#0F172A)** to establish a premium, "night-mode" environment. 

- **Primary (Electric Blue):** Reserved exclusively for high-priority actions like "Place Bid" or "Buy Now."
- **Success (Emerald):** Used to signify winning status, completed transactions, and positive price movement.
- **Error (Rose):** Indicates outbid notifications, expired listings, or system errors.
- **Surface:** A lighter navy (#1E293B) is used to distinguish containers, cards, and navigation elements from the base background.

## Typography

The system utilizes **Inter** for its exceptional legibility at small sizes and its neutral, professional character. To emphasize the technical nature of digital assets and ensure the countdown timers do not "jitter" as numbers change, **JetBrains Mono** is employed for all tabular data, time-remaining indicators, and transaction hashes.

- **Headlines:** Bold and tight for a focused, editorial feel.
- **Body:** Sufficient line height to maintain readability during rapid data updates.
- **Labels:** Monospaced and uppercase for metadata, ensuring clear distinction from narrative text.

## Layout & Spacing

The layout utilizes a **12-column fluid grid** for desktop dashboards, allowing for multiple data panels (e.g., live feed, bid history, asset preview) to coexist. 

- **Desktop (1440px+):** Centered fixed-width container for content, using 24px gutters.
- **Tablet (768px - 1439px):** Transitions to an 8-column layout with 16px margins.
- **Mobile (<767px):** Single-column stacked layout with 16px horizontal safe-zones. 

Spacing follows a **4px baseline grid**, ensuring that dense data tables and bid inputs remain perfectly aligned and compact.

## Elevation & Depth

Depth is communicated through **Tonal Layers** rather than heavy shadows. 

1. **Level 0 (Base):** The #0F172A background.
2. **Level 1 (Cards/Panels):** Surface color #1E293B with a subtle 1px border (#334155).
3. **Level 2 (Modals/Popovers):** Surface color with a "Glass" effect (Backdrop blur: 12px) and a low-opacity white inner stroke to simulate a light source from above.

Shadows, when used, are highly diffused (20% opacity black) and used only to separate floating elements like tooltips from the main interface.

## Shapes

The design system uses **Soft (0.25rem)** roundedness to maintain a technical and "engineered" appearance. 

- **Buttons & Inputs:** Use the base 4px (0.25rem) radius.
- **Cards & Asset Previews:** Use 8px (0.5rem) to provide a softer frame for digital artwork.
- **Status Indicators:** Use a full pill shape (999px) to clearly distinguish them from interactive buttons.

## Components

### Buttons
- **Primary:** Solid Electric Blue with white text. High contrast for critical actions.
- **Secondary:** Outlined with a 1px slate border.
- **Ghost:** No background or border, used for navigation or low-priority utility actions.

### Auction Cards
Cards feature a large media area at the top, a "Live" badge (Success color) in the corner, and a dedicated monospaced footer for the current bid and countdown timer.

### Input Fields
Darker than the surface color (#0F172A) with a focus state that glows slightly with the Primary Blue. Use "Prefix" icons for currency (e.g., ETH, USD symbols) to ensure clarity.

### Chips & Badges
- **Live Now:** Pulsing green dot with "LIVE" text in JetBrains Mono.
- **High Bid:** Primary blue background, white text.
- **Sold:** Neutral slate background with semi-transparent text.

### Real-Time Bid Feed
A vertical list component where new entries slide in from the top. Winning bids are highlighted with a subtle green left-border accent.