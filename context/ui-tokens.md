# UI Tokens — Design System

> Tailwind CSS v4 with CSS custom properties (OKLCH color space). Config defined in `app/globals.css`.

## Theme Configuration

| Property | Value |
|---|---|
| Config file | `app/globals.css` — `@theme inline` block (lines 7–49) |
| Framework | Tailwind CSS v4 (no JS config file, CSS-driven via `@theme`) |
| PostCSS | `@tailwindcss/postcss` in `postcss.config.mjs` |
| Dark mode | Inverted: `@custom-variant dark (&:is(.light *))` — `.light` class on `<body>` activates the `.dark` variant |
| Animation | `tw-animate-css` — enter/exit utilities |
| Shadcn | `shadcn/tailwind.css` — scroll-fade, shimmer, Radix data-* variants |

## Font Tokens

| Token | Value | Source |
|---|---|---|
| `--font-sans` | Plus Jakarta Sans | Google Fonts, weights 300–800 |
| `--font-heading` | Plus Jakarta Sans (same as sans) | `font-heading` utility class |
| `--font-mono` | Geist Mono | Google Fonts |

Usage: `font-sans`, `font-heading`, `font-mono` — Tailwind utility classes map to these.

## Radius Tokens

| Token | Value | `@theme` key |
|---|---|---|
| `--radius` | `0.625rem` (root) | — |
| `--radius-sm` | `0.375rem` | `radius-sm` |
| `--radius-md` | `0.5rem` | `radius-md` |
| `--radius-lg` | `0.625rem` | `radius-lg` |
| `--radius-xl` | `0.875rem` | `radius-xl` |
| `--radius-2xl` | `1.125rem` | `radius-2xl` |
| `--radius-3xl` | `1.375rem` | `radius-3xl` |
| `--radius-4xl` | `1.625rem` | `radius-4xl` |

## Color Tokens — Light Mode (`:root`)

| Token | Light Value | Utility |
|---|---|---|
| `--background` | `oklch(1 0 0)` — white | `bg-background` |
| `--foreground` | `oklch(0.145 0 0)` — near-black | `text-foreground` |
| `--card` | `oklch(1 0 0)` | `bg-card` |
| `--card-foreground` | `oklch(0.145 0 0)` | `text-card-foreground` |
| `--popover` | `oklch(1 0 0)` | `bg-popover` |
| `--popover-foreground` | `oklch(0.145 0 0)` | `text-popover-foreground` |
| `--primary` | `oklch(0.555 0.163 48.998)` — amber | `bg-primary` |
| `--primary-foreground` | `oklch(0.987 0.022 95.277)` — off-white | `text-primary-foreground` |
| `--secondary` | `oklch(0.967 0.001 286.375)` — cool gray | `bg-secondary` |
| `--secondary-foreground` | `oklch(0.21 0.006 285.885)` | `text-secondary-foreground` |
| `--muted` | `oklch(0.97 0 0)` | `bg-muted` |
| `--muted-foreground` | `oklch(0.556 0 0)` — medium gray | `text-muted-foreground` |
| `--accent` | `oklch(0.97 0 0)` | `bg-accent` |
| `--accent-foreground` | `oklch(0.205 0 0)` | `text-accent-foreground` |
| `--destructive` | `oklch(0.577 0.245 27.325)` — red | `bg-destructive` |
| `--border` | `oklch(0.922 0 0)` — light gray | `border-border` |
| `--input` | `oklch(0.922 0 0)` | `border-input` |
| `--ring` | `oklch(0.708 0 0)` — mid gray | `ring-ring` |
| `--chart-1` | `oklch(0.879 0.169 91.605)` — yellow | `text-chart-1` |
| `--chart-2` | `oklch(0.769 0.188 70.08)` — orange | `text-chart-2` |
| `--chart-3` | `oklch(0.666 0.179 58.318)` — amber | `text-chart-3` |
| `--chart-4` | `oklch(0.555 0.163 48.998)` — primary amber | `text-chart-4` |
| `--chart-5` | `oklch(0.473 0.137 46.201)` — dark amber | `text-chart-5` |

## Color Tokens — Dark Mode (`.dark`)

| Token | Dark Value |
|---|---|
| `--background` | `oklch(0.145 0 0)` — near-black |
| `--foreground` | `oklch(0.985 0 0)` — near-white |
| `--primary` | `oklch(0.473 0.137 46.201)` — darker amber |
| `--primary-foreground` | `oklch(0.987 0.022 95.277)` — same as light |
| `--secondary` | `oklch(0.274 0.006 286.033)` — dark cool gray |
| `--muted` | `oklch(0.269 0 0)` |
| `--muted-foreground` | `oklch(0.708 0 0)` |
| `--destructive` | `oklch(0.704 0.191 22.216)` |
| `--border` | `oklch(1 0 0 / 10%)` — white at 10% |
| `--input` | `oklch(1 0 0 / 15%)` |
| `--ring` | `oklch(0.556 0 0)` |

> Note: Dark mode is currently inactive — the app forces `.light` on `<body>`. Dark tokens are defined for future use.

## Sidebar Tokens

| Token | Light | Dark |
|---|---|---|
| `--sidebar` | `oklch(0.985 0 0)` | `oklch(0.205 0 0)` |
| `--sidebar-foreground` | `oklch(0.145 0 0)` | `oklch(0.985 0 0)` |
| `--sidebar-primary` | `oklch(0.666 0.179 58.318)` | `oklch(0.769 0.188 70.08)` |
| `--sidebar-primary-foreground` | `oklch(0.987 0.022 95.277)` | `oklch(0.279 0.077 45.635)` |
| `--sidebar-accent` | `oklch(0.97 0 0)` | `oklch(0.269 0 0)` |
| `--sidebar-accent-foreground` | `oklch(0.205 0 0)` | `oklch(0.985 0 0)` |
| `--sidebar-border` | `oklch(0.922 0 0)` | `oklch(1 0 0 / 10%)` |
| `--sidebar-ring` | `oklch(0.708 0 0)` | `oklch(0.556 0 0)` |

## Critical Rules

- **Never use hardcoded hex values or raw Tailwind color classes** — always use theme tokens (`text-foreground`, `bg-card`, `border-border`, etc.)
- **On primary backgrounds** use `bg-white/*` overlay for hover states (e.g., `hover:bg-white/10`), NOT `bg-primary-foreground/*`
- **Dropdowns on primary backgrounds** use `bg-background` (light surface)
- **Image placeholders** use `bg-muted` with `ImageIcon` in `text-muted-foreground/30` — never emoji or text
- The token `bg-primary-background` does NOT exist — use `bg-primary-foreground` for active indicators on primary backgrounds

## Shadcn/ui Style Config

```json
{
  "style": "radix-nova",
  "tailwind": { "config": "", "css": "app/globals.css", "baseColor": "neutral", "cssVariables": true },
  "iconLibrary": "lucide",
  "aliases": { "components": "@/components", "ui": "@/components/ui" }
}
```
