# Aesthete ("Serene Atelier") — Frontend & Design Replication Guide

## . At a glance

| Item | Value |
|---|---|
| Framework | Next.js **15.5.4** (App Router, RSC), React **19.1.0**, TypeScript |
| Styling | **Tailwind CSS v4** (`@tailwindcss/postcss`, CSS-first config, no `tailwind.config.js`) + `tw-animate-css` |
| Component kit | **shadcn/ui**, style `new-york`, base color `neutral`, CSS variables on, icons `lucide-react` |
| Primitives | Radix UI (only `accordion` is actually used by app code), `class-variance-authority`, `clsx`, `tailwind-merge` |
| Fonts (intended) | **Cormorant Garamond** (headings) + **Inter** (body) via `next/font/google` |
| Color space | **OKLCH** tokens, warm neutral palette with one terracotta accent |
| Theming | Light + dark token sets defined; dark mode **not wired up** (see §12) |
| Other | `@vercel/analytics`, `next-themes` (installed, unused), `sonner`, `react-hook-form`, `zod`, `recharts` (all installed, unused by pages) |
| Data | All hard-coded in components. No API, no global state, no persistence |

**Design in one sentence:** a quiet, editorial, luxury-minimal storefront — warm off-white canvas, near-black warm-brown text, thin light-weight serif headlines, uppercase letter-spaced nav, sharp (almost square) corners, large 3:4 portrait photography with slow zoom-on-hover, and a single muted terracotta accent.
  
## . Setup to reproduce the base

```bash
# 1. Next 15 + Tailwind v4 project
npx create-next-app@latest my-app --ts --app --tailwind --no-src-dir --import-alias "@/*"

# 2. shadcn (style new-york, base color neutral, CSS variables yes)
npx shadcn@latest init
npx shadcn@latest add button accordion

# 3. Extras this design uses
npm i lucide-react tw-animate-css class-variance-authority clsx tailwind-merge
npm i @vercel/analytics      # optional
```

`components.json` (relevant parts):
```json
{
  "style": "new-york",
  "rsc": true,
  "tsx": true,
  "tailwind": { "config": "", "css": "app/globals.css", "baseColor": "neutral", "cssVariables": true, "prefix": "" },
  "aliases": { "components": "@/components", "utils": "@/lib/utils", "ui": "@/components/ui", "lib": "@/lib", "hooks": "@/hooks" },
  "iconLibrary": "lucide"
}
```

`postcss.config.mjs`:
```js
const config = { plugins: { '@tailwindcss/postcss': {} } }
export default config
```

`lib/utils.ts`:
```ts
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)) }
```

`next.config.mjs` uses `images: { unoptimized: true }` and `typescript.ignoreBuildErrors: true`. The app uses plain `<img>` tags, not `next/image`. You can keep that or switch to `next/image`.

---

## . Design tokens

### 4.1 Color palette (OKLCH, from `app/globals.css`)

Hex values are my own OKLCH→sRGB conversion, so treat them as approximate. **Use the OKLCH values as the source of truth.**

| Token | Light | ≈Hex | Dark | ≈Hex |
|---|---|---|---|---|
| `--background` | `oklch(0.97 0.01 85)` | `#F8F5EE` | `oklch(0.2 0.01 85)` | `#181611` |
| `--foreground` | `oklch(0.25 0.01 85)` | `#24211C` | `oklch(0.95 0.005 85)` | `#F0EEEB` |
| `--card` / `--popover` | `oklch(0.98 0.005 85)` | `#FAF8F5` | `oklch(0.22 0.01 85)` | `#1D1A15` |
| `--primary` | `oklch(0.28 0.015 85)` | `#2C2821` | `oklch(0.95 0.005 85)` | `#F0EEEB` |
| `--primary-foreground` | `oklch(0.98 0.005 85)` | `#FAF8F5` | `oklch(0.25 0.01 85)` | `#24211C` |
| `--secondary` | `oklch(0.88 0.015 75)` | `#DDD6CD` | `oklch(0.3 0.015 85)` | `#312D25` |
| `--muted` | `oklch(0.92 0.01 80)` | `#E8E4DD` | `oklch(0.28 0.01 85)` | `#2B2923` |
| `--muted-foreground` | `oklch(0.5 0.01 85)` | `#66635D` | `oklch(0.65 0.01 85)` | `#928F88` |
| **`--accent`** (terracotta) | `oklch(0.65 0.08 45)` | `#B98066` | same | same |
| `--accent-foreground` | `oklch(0.98 0.005 85)` | `#FAF8F5` | same | same |
| `--destructive` | `oklch(0.577 0.245 27.325)` | `#E7000B` | `oklch(0.5 0.2 27)` | `#BB0916` |
| `--border` / `--input` | `oklch(0.88 0.01 80)` | `#DBD7D0` | `oklch(0.3 0.01 85)` | `#302D28` |
| `--ring` | `oklch(0.65 0.08 45)` | `#B98066` | same | same |
| `--chart-1…5` | accent-family: `(0.65 0.08 45)`, `(0.6 0.06 75)`, `(0.55 0.05 95)`, `(0.7 0.07 55)`, `(0.5 0.04 85)` | `#B98066 #967B57 #7B7250 #C19375 #6E6249` | same | same |

How the palette works:
- **Every neutral sits on hue 85 (warm yellow-brown) at chroma ≤ 0.015.** That's what makes whites feel like paper and blacks feel like espresso instead of cold gray.
- **There's exactly one chromatic color:** the terracotta accent (hue 45, chroma 0.08). It's used sparingly: hover title color on product cards, selected swatch/size border, wishlist heart fill, cart badge, large stat numbers, icon circles, text links ("Size Guide").
- `primary` is a warm near-black (`#2C2821`), not pure black. Primary buttons are dark brown with cream text.
- Sidebar tokens exist (shadcn default) but no sidebar is used.

### 4.2 Opacity-based surface system

The design relies on **alpha of existing tokens** rather than extra colors:

| Use | Class |
|---|---|
| Subtle tinted section / panel | `bg-muted/30` |
| Frosted navbar | `bg-background/80 backdrop-blur-md` |
| Floating icon button over photo | `bg-background/80 backdrop-blur-sm` |
| Hover details panel over photo | `bg-background/95 backdrop-blur-sm` |
| Primary hover | `hover:bg-primary/90` |
| Body text on hero | `text-foreground/80` or `/90` |
| Inactive nav link | `text-foreground/70` → `hover:text-foreground` |
| Icon circle bg | `bg-accent/10` |
| Photo scrim (bottom) | `bg-gradient-to-t from-foreground/60 to-transparent` |
| Modal overlay | `bg-foreground/80 backdrop-blur-sm` |
| Text on dark scrim | `text-background`, `text-background/90`, `/80` |

### 4.3 Border radius — effectively square

`--radius: 0.125rem` (2px). The Tailwind theme derives:

| Class | Formula | Result |
|---|---|---|
| `rounded-sm` | `radius − 4px` | negative → renders as 0 |
| `rounded-md` | `radius − 2px` | **0px** |
| `rounded-lg` | `radius` | 2px |
| `rounded-xl` | `radius + 4px` | 6px |
| `rounded-full` | — | pills/circles |

Because shadcn `Button`, `Input`, `Select` etc. use `rounded-md`, **buttons and inputs are sharp rectangles.** Images, cards-as-sections and panels have no radius at all. `rounded-full` is used only for: color swatches (`w-12 h-12`), the about-page icon circles (`w-12 h-12`), and the cart count badge. This sharp-corner look is a core part of the identity — keep `--radius: 0.125rem`.

### 4.4 Typography

**Intended pairing**
- Display/headings: **Cormorant Garamond**, weights 300/400/500/600, CSS var `--font-cormorant`
- Body/UI: **Inter**, var `--font-inter`

**Scale used** (always `font-serif font-light` for headings):

| Role | Classes |
|---|---|
| Hero H1 | `font-serif text-5xl md:text-7xl lg:text-8xl font-light text-balance` |
| Page H1 (shop/collections/lookbook) | `font-serif text-4xl md:text-6xl font-light` |
| Page H1 (cart/wishlist) | `font-serif text-4xl md:text-5xl font-light` |
| Section H2 | `font-serif text-4xl md:text-5xl font-light` |
| Smaller H2 ("Complete the Look", Certifications) | `font-serif text-3xl md:text-4xl font-light` |
| Card/tile H3 on photo | `font-serif text-2xl md:text-3xl font-light` |
| Order Summary / feature H3 | `font-serif text-2xl font-light` |
| PDP title | `font-serif text-3xl md:text-4xl font-light` |
| Big stat number | `font-serif text-4xl md:text-5xl font-light text-accent` |
| Logo | `font-serif text-2xl md:text-3xl font-light tracking-wide` |
| Lead paragraph | `text-lg md:text-xl leading-relaxed` |
| Body | `text-muted-foreground leading-relaxed` |
| Small body / list | `text-sm text-muted-foreground` |
| Micro | `text-xs text-muted-foreground` |
| Nav links / column headings | `text-sm tracking-wider uppercase` (`font-medium` for footer headings) |
| Product name | `text-base font-medium` |
| Price | `text-sm text-muted-foreground` (grid) / `text-2xl text-foreground` (PDP) |
| CTA text | `text-base tracking-wider` |

Rules to copy: headings are **always light (300)**; uppercase text is **always letter-spaced** (`tracking-wider`); long headings get `text-balance`; body copy uses `leading-relaxed`; `antialiased` on `<body>`.

### 4.5 Spacing & layout constants

| Constant | Value |
|---|---|
| Page container | `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8` (narrower variants: `max-w-6xl` cart, `max-w-5xl`, `max-w-4xl`, `max-w-3xl`, `max-w-2xl` for text) |
| Navbar | `fixed top-0 inset-x-0 z-50`, inner height `h-16 md:h-20` |
| Page top offset | `<main className="pt-24 pb-16 …">` (clears the fixed nav) |
| Section vertical rhythm | `py-24` (big), `py-16` (impact band), `mb-24` between about-page sections |
| Section header block | `text-center mb-16` (h2 `mb-4`, subtitle `max-w-2xl mx-auto`) |
| Product grid | `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12` |
| Category tiles | `grid grid-cols-1 md:grid-cols-3 gap-6` |
| Hero | `h-screen` (home) / `h-[60vh]` (about) |
| Image aspect | `aspect-[3/4]` for all product/tile/lookbook images; `aspect-[21/9]` for collection banners |
| Footer | `mt-24`, `py-12 md:py-16`, `grid md:grid-cols-4` (brand spans 2) |
| Breakpoints | Tailwind defaults: `sm 640`, `md 768`, `lg 1024`. Mobile nav switches at `md` |

---

## . The stylesheet (`app/globals.css`) — copy this verbatim

```css
@import "tailwindcss";
@import "tw-animate-css";

@custom-variant dark (&:is(.dark *));

:root {
  /* Warm neutral color palette for Serene Atelier */
  --background: oklch(0.97 0.01 85);
  --foreground: oklch(0.25 0.01 85);
  --card: oklch(0.98 0.005 85);
  --card-foreground: oklch(0.25 0.01 85);
  --popover: oklch(0.98 0.005 85);
  --popover-foreground: oklch(0.25 0.01 85);
  --primary: oklch(0.28 0.015 85);
  --primary-foreground: oklch(0.98 0.005 85);
  --secondary: oklch(0.88 0.015 75);
  --secondary-foreground: oklch(0.25 0.01 85);
  --muted: oklch(0.92 0.01 80);
  --muted-foreground: oklch(0.5 0.01 85);
  --accent: oklch(0.65 0.08 45);
  --accent-foreground: oklch(0.98 0.005 85);
  --destructive: oklch(0.577 0.245 27.325);
  --destructive-foreground: oklch(0.98 0.005 85);
  --border: oklch(0.88 0.01 80);
  --input: oklch(0.88 0.01 80);
  --ring: oklch(0.65 0.08 45);
  --chart-1: oklch(0.65 0.08 45);
  --chart-2: oklch(0.6 0.06 75);
  --chart-3: oklch(0.55 0.05 95);
  --chart-4: oklch(0.7 0.07 55);
  --chart-5: oklch(0.5 0.04 85);
  --radius: 0.125rem;
  --sidebar: oklch(0.97 0.01 85);
  --sidebar-foreground: oklch(0.25 0.01 85);
  --sidebar-primary: oklch(0.28 0.015 85);
  --sidebar-primary-foreground: oklch(0.98 0.005 85);
  --sidebar-accent: oklch(0.92 0.01 80);
  --sidebar-accent-foreground: oklch(0.25 0.01 85);
  --sidebar-border: oklch(0.88 0.01 80);
  --sidebar-ring: oklch(0.65 0.08 45);
}

.dark {
  --background: oklch(0.2 0.01 85);
  --foreground: oklch(0.95 0.005 85);
  --card: oklch(0.22 0.01 85);
  --card-foreground: oklch(0.95 0.005 85);
  --popover: oklch(0.22 0.01 85);
  --popover-foreground: oklch(0.95 0.005 85);
  --primary: oklch(0.95 0.005 85);
  --primary-foreground: oklch(0.25 0.01 85);
  --secondary: oklch(0.3 0.015 85);
  --secondary-foreground: oklch(0.95 0.005 85);
  --muted: oklch(0.28 0.01 85);
  --muted-foreground: oklch(0.65 0.01 85);
  --accent: oklch(0.65 0.08 45);
  --accent-foreground: oklch(0.98 0.005 85);
  --destructive: oklch(0.5 0.2 27);
  --destructive-foreground: oklch(0.95 0.005 85);
  --border: oklch(0.3 0.01 85);
  --input: oklch(0.3 0.01 85);
  --ring: oklch(0.65 0.08 45);
  --chart-1: oklch(0.65 0.08 45);
  --chart-2: oklch(0.6 0.06 75);
  --chart-3: oklch(0.55 0.05 95);
  --chart-4: oklch(0.7 0.07 55);
  --chart-5: oklch(0.5 0.04 85);
  --sidebar: oklch(0.2 0.01 85);
  --sidebar-foreground: oklch(0.95 0.005 85);
  --sidebar-primary: oklch(0.65 0.08 45);
  --sidebar-primary-foreground: oklch(0.98 0.005 85);
  --sidebar-accent: oklch(0.28 0.01 85);
  --sidebar-accent-foreground: oklch(0.95 0.005 85);
  --sidebar-border: oklch(0.3 0.01 85);
  --sidebar-ring: oklch(0.65 0.08 45);
}

@theme inline {
  --font-sans: var(--font-geist-sans);   /* ⚠ see §6 — change this */
  --font-mono: var(--font-geist-mono);
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-ring: var(--sidebar-ring);
}

@layer base {
  * {
    @apply border-border outline-ring/50;
  }
  body {
    @apply bg-background text-foreground;
  }
}
```

---

## . Font wiring — important

**What the repo does** (`app/layout.tsx`):

```tsx
import { Cormorant_Garamond, Inter } from "next/font/google"

const cormorant = Cormorant_Garamond({
  subsets: ["latin"], weight: ["300","400","500","600"],
  variable: "--font-cormorant", display: "swap",
})
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" })

// <body className={`font-sans ${inter.variable} ${cormorant.variable} antialiased`}>
```

**The gap:** the CSS theme maps `--font-sans` to `--font-geist-sans` (a leftover v0 default; Geist is never loaded in the layout), and **nothing maps `font-serif` to `--font-cormorant`**. By reading the code, that means `font-serif` falls back to Tailwind's default serif stack (Georgia/Times-like) and `font-sans` points at an undefined variable. So the Cormorant/Inter pairing is loaded but probably **not actually applied** **[verify by running the app and inspecting computed `font-family`]**.

**To get the intended look, change the `@theme inline` font lines to:**

```css
@theme inline {
  --font-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif;
  --font-serif: var(--font-cormorant), ui-serif, Georgia, serif;
  /* …rest unchanged… */
}
```

Cormorant Garamond is a delicate display face with small x-height; at weight 300 it needs the large sizes listed in §4.4 to stay readable. Don't use it below ~`text-2xl` except for the footer logo.

---

## . Global patterns (reuse everywhere)

### 7.1 Page shell
```tsx
<div className="min-h-screen">
  <Navigation />
  <main className="pt-24 pb-16 px-4 sm:px-6 lg:px-8">
    <div className="max-w-7xl mx-auto">…</div>
  </main>
  <Footer />
</div>
```
Every page repeats this shell (no shared layout wrapper). Nav and footer are imported per page.

### 7.2 Centered page header
```tsx
<div className="mb-12 text-center">
  <h1 className="font-serif text-4xl md:text-6xl font-light text-foreground mb-4">Shop All</h1>
  <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed">Subtitle…</p>
</div>
```

### 7.3 Image zoom on hover (signature interaction)
Wrapper has `group relative overflow-hidden bg-muted aspect-[3/4]`; image has:
```
w-full h-full object-cover transition-transform duration-700 group-hover:scale-105
```
`bg-muted` shows while the image loads or if it fails.

### 7.4 Text-over-photo tile
```tsx
<Link className="group relative aspect-[3/4] overflow-hidden bg-muted">
  <img className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
  <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 to-transparent" />
  <div className="absolute bottom-0 left-0 right-0 p-6 text-background">
    <h3 className="font-serif text-2xl md:text-3xl font-light mb-2">Title</h3>
    <p className="text-sm text-background/90">Subtitle</p>
  </div>
</Link>
```
Because the scrim is `foreground` (dark) and text is `background` (light), this adapts automatically if dark mode is enabled.

### 7.5 Buttons (shadcn `Button`, restyled via props)
Base (from `components/ui/button.tsx`): `inline-flex items-center justify-center gap-2 text-sm font-medium transition-all rounded-md` (= square here), focus ring `ring-ring/50 ring-[3px]`, svg auto-sized `size-4`.

| Variant | Look |
|---|---|
| `default` | `bg-primary text-primary-foreground hover:bg-primary/90` |
| `outline` | `border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground` |
| `ghost` | `hover:bg-accent hover:text-accent-foreground` |
| sizes | `default h-9 px-4`, `sm h-8 px-3`, `lg h-10 px-6`, `icon size-9` |

Project conventions layered on top:
- **Primary CTA:** `size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 px-8 py-6 text-base tracking-wider"` (the `py-6` makes it ~tall, ~64px).
- **Secondary CTA:** `variant="outline" size="lg" className="px-8 py-6 text-base tracking-wider bg-transparent"`. The `bg-transparent` is added on **every** outline button so the section background shows through.
- **Light-on-photo ghost button:** `variant="outline" className="border-background text-background hover:bg-background hover:text-foreground bg-transparent"`.
- **Floating icon over photo:** `variant="ghost" size="icon" className="bg-background/80 backdrop-blur-sm hover:bg-background"`.
- **Full-width checkout/add:** `className="w-full bg-primary … py-6"`.

Note: because `--accent` is terracotta, the shadcn outline/ghost **hover state turns terracotta with near-white text** — that's an intentional-feeling accent flash on hover (e.g. nav icon buttons, filter pills).

### 7.6 Panels
- Quiet panel: `p-8 bg-muted/30 border border-border` (about-page value cards)
- Compact panel: `p-4 bg-muted/30 border border-border` (PDP fabric box)
- Sticky summary: `bg-muted/30 border border-border p-6 sticky top-24`
- Dividers: `border-b border-border` / `border-t border-border`. Global `* { @apply border-border }` means even a bare `border` is the warm tone.

---



## . Motion & interaction summary

| Where | Effect | Classes |
|---|---|---|
| All photo tiles | Slow zoom | `transition-transform duration-700 group-hover:scale-105` |
| Product card | Dark tint, wishlist button drops in, fabric panel rises | JS hover state + `transition-all duration-300` / `transition-opacity duration-300` |
| Product title | Turns terracotta on hover | `group-hover:text-accent transition-colors` |
| Nav / footer links | Fade from 70% to 100% | `transition-colors` |
| Swatch | Scales up when selected | `scale-110 transition-all` |
| Size / thumbnail | Border color change | `transition-colors` |
| Accordion | Height animate + chevron rotate | `animate-accordion-down/up` (from `tw-animate-css`), `rotate-180` |
| Navbar | Frosted blur always on | `backdrop-blur-md` |
| Buttons | Subtle color shift | `transition-all`, `hover:bg-primary/90` |

There is no scroll animation, page transition, or skeleton loading. Motion is restrained and slow, which suits the brand.

---

## . Imagery & assets

- Photography style: soft, neutral-toned, natural light, minimal backgrounds, flowing natural fabrics; models/garments in beige, ivory, camel, charcoal.
- All product images are portrait **3:4** and cropped with `object-cover`.
- Hero is landscape and full-bleed.
- Tiles show `bg-muted` while loading.
- Files in `public/` (present): 9 product shots (`linen-shirt-natural-beige.jpg`, `wide-leg-trousers-neutral.jpg`, `silk-slip-dress-minimal.jpg`, `cashmere-sweater-neutral.jpg`, `tailored-blazer-minimal.jpg`, `cotton-midi-skirt-flowing.jpg`, `ribbed-tank-top-minimal.jpg`, `wool-coat-elegant-neutral.jpg`, `linen-dress-flowing-natural.jpg`), 3 category/hero shots, icons (`icon.svg`, `icon-light-32x32.png`, `icon-dark-32x32.png`, `apple-icon.png`), v0 placeholders.
- **Referenced but missing from the repo (these 404):** `about-hero-sustainable-fashion-atelier.jpg`, `collection-spring-summer-2024.jpg`, `collection-essentials.jpg`, `collection-autumn-winter-2023.jpg`, `linen-shirt-detail-texture.jpg`, `linen-shirt-styled-look.jpg`, and all six `lookbook-outfit-N-*.jpg`. The `|| "/placeholder.svg"` fallback only triggers on empty strings, **not** on a failed load. When replicating, supply your own images or add an `onError` fallback.

Metadata: title `"Serene Atelier - Timeless Clothing"`, description `"Discover mindfully crafted clothing that honors both style and sustainability"`.

---

## . Replication checklist

1. Scaffold Next 15 + Tailwind v4 + shadcn (new-york, neutral, CSS variables) (§3).
2. Paste the palette and theme from §5 into `app/globals.css` — keep `--radius: 0.125rem`.
3. Load **Cormorant Garamond (300–600)** and **Inter** in `layout.tsx` and **fix the `@theme inline` font mapping** (§6). Add `antialiased` to `<body>`.
4. Install only `button` (and `accordion` if you need a PDP).
5. Build `Navigation` and `Footer` (§8.1, §8.2); use the page shell (§7.1) with `pt-24` under the fixed nav.
6. Establish heading classes: `font-serif font-light` + the size scale (§4.4). Uppercase = `tracking-wider`.
7. Use `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8` containers, `py-24` section rhythm.
8. Use the 3:4 image tile with `duration-700 scale-105` zoom and `foreground`-based scrims (§7.3, §7.4).
9. Style buttons per §7.5: tall `py-6` primary CTAs, `bg-transparent` outline buttons, letter-spaced labels.
10. Use `bg-muted/30` + `border-border` for panels; use the accent **only** for hover titles, selections, badges, hearts, stat numbers, and icon circles.
11. Add real images with a 3:4 crop, warm/neutral grading.
12. Improve on the source: touch-friendly hover reveals, real dialog for modals, enable dark mode, shared cart state.

---

## Prompt you can give an AI/dev to apply this to another project

> Restyle the project to match "Serene Atelier": Tailwind v4 + shadcn/ui (new-york, neutral). Use the OKLCH token set from `app/globals.css` (warm neutrals on hue ~85, terracotta accent `oklch(0.65 0.08 45)`, `--radius: 0.125rem` so buttons/inputs are square). Headings use Cormorant Garamond weight 300 (`font-serif font-light`, large sizes: `text-4xl md:text-5xl/6xl`, hero up to `lg:text-8xl`, `text-balance`); body uses Inter with `text-muted-foreground leading-relaxed`. Navigation is a fixed frosted bar (`bg-background/80 backdrop-blur-md border-b`) with a serif wordmark, uppercase `tracking-wider` links at 70% opacity, and ghost icon buttons. Layout containers are `max-w-7xl px-4 sm:px-6 lg:px-8`, sections `py-24`, with `pt-24` under the nav. Use 3:4 portrait imagery with `transition-transform duration-700 group-hover:scale-105`, gradient scrims from `foreground`, and `text-background` captions. Primary buttons are `size="lg"` dark-brown with `py-6 tracking-wider`; secondary are outline with `bg-transparent`. Panels are `bg-muted/30 border border-border`. Use the accent color sparingly (hover titles, selected states, badges, hearts, stat numerals). Keep motion slow and minimal. Footer is `bg-muted/30 border-t` in a 4-column grid with uppercase small headings.
