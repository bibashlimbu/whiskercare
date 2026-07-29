# UI Registry — WhiskerCare Hub

> Established via `/imprint audit` on 2026-07-16.
> Reference of visual patterns every component must match. Read this before building any UI.

## Baseline — Established 2026-07-16

| Property         | Correct class / pattern |
| ---------------- | ----------------------- |
| Card surface     | `rounded-xl bg-card ring-1 ring-foreground/10` (shadcn default) OR `rounded-xl border border-border bg-card` for custom cards |
| Card padding     | `--card-spacing` (`p-4` default, `p-3` sm) · compact cards may use `p-3` |
| Button radius    | `rounded-lg` (base) · CTA overrides `rounded-full shadow-md` allowed |
| Button variants  | per `components/ui/button.tsx` · default `bg-primary text-primary-foreground hover:bg-primary/80` |
| Input surface    | `rounded-lg border border-input bg-transparent` (input/textarea/select-trigger/input-group) |
| Input focus      | `focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50` |
| Dialog/Sheet     | `rounded-xl bg-popover text-popover-foreground ring-1 ring-foreground/10` · footer `rounded-b-xl border-t bg-muted/50` |
| Dropdown/Select  | content `rounded-lg bg-popover shadow-md ring-1 ring-foreground/10` · items `rounded-md focus:bg-accent focus:text-accent-foreground` |
| Badge            | `rounded-4xl border border-transparent` · pill override `rounded-full` allowed · variants per `components/ui/badge.tsx` |
| Avatar           | `rounded-full` (root/image/fallback) · indicator `rounded-full bg-primary text-primary-foreground ring-2 ring-background` |
| Separator/border | `border-border` · separators `bg-border` |
| Shadow           | rest = ring/border · hover lift = `shadow-md` · popovers = `shadow-md`/`shadow-lg` · cards at rest use NO shadow |
| Image placeholder| `bg-muted` container + `ImageIcon` (`lucide-react`) `text-muted-foreground/30` · NEVER emoji or text |
| Stars/ratings    | full `fill-primary text-primary` · half `fill-primary/50 text-primary` · empty `text-muted-foreground/30` · NEVER raw amber/red |
| On-primary hover | `bg-white/10`–`bg-white/15` (header, cart, wishlist) |
| Status pills     | active/confirmed `bg-primary/10 text-primary` · negative/cancelled `bg-destructive/10 text-destructive` · neutral `bg-muted text-muted-foreground` · NEVER raw blue/green/red |

### Radius scale (by component type)
- Cards / panels / dialogs / sheets → `rounded-xl`
- Buttons / inputs / dropdowns / admin inner panels → `rounded-lg`
- Menu items / inner chips / filter chips → `rounded-md`
- Badges (base) → `rounded-4xl` · pills/avatars/icon buttons → `rounded-full`

### Critical rules (enforced)
- NEVER hardcoded hex values or raw Tailwind palette classes (`bg-gray-*`, `text-red-500`, `bg-white` as standalone, `from-blue-500`, etc.) — use theme tokens.
- On primary backgrounds, hover uses `bg-white/*` overlay, NOT `bg-primary-foreground/*`.
- `bg-black/10` scrims in `dialog.tsx`/`sheet.tsx` are compliant overlay primitives.
- `bg-white/10`–`bg-white/15` header hovers are compliant per `ui-tokens.md:101`.
- Auth Google/Facebook SVG `fill="#..."` brand logos are EXEMPT (documented brand colors).

## Components to fix (deviations from baseline)

All items below were RESOLVED on 2026-07-16:

- `components/ui/password-strength.tsx` — raw palette → token tiers (`bg-muted`/`bg-destructive`/`bg-primary`, `text-destructive`/`text-primary`)
- `components/root/wishlist-toggle-button.tsx` — `text-red-500/400` → `text-destructive`
- `components/root/product-reviews.tsx` — `fill-amber-400` → `fill-primary text-primary`
- `components/root/product-detail-client.tsx` — `fill-amber-400` → `fill-primary text-primary`
- `components/root/category-section.tsx` — raw gradients + `text-white` → token fallbacks (`bg-primary`/`bg-chart-*` tints, `text-primary-foreground`)
- `components/root/brand-section.tsx` — raw gradient fallbacks → token fallbacks
- `components/root/hero-carousel.tsx` — `bg-black/*` overlays + `shadow-black/20` → `bg-foreground/*` + `shadow-foreground/20`
- `components/root/search-bar.tsx` — white overlay standardized to `bg-white/10`–`bg-white/15`
- `components/admin/products/product-editor-panel.tsx` — `bg-black/40` hover overlay → `bg-foreground/40`
- `components/admin/bookings/bookings-workspace.tsx` — `text-green-600`/`text-blue-600` → `text-primary`/`text-muted-foreground`
- `app/(auth)/verify-email/page.tsx` — `text-green-500` → `text-primary`; OTP input → `rounded-lg border-input bg-transparent` + `ring-ring/50`
- `app/(user)/dashboard/orders/page.tsx` — raw blue/green status pills → `bg-primary/10 text-primary` / `bg-chart-4/10 text-chart-4` / `bg-destructive/10 text-destructive`
- `components/root/product-card.tsx` — emoji 🐾 → `bg-muted` + `ImageIcon text-muted-foreground/30`

### Exempt (do NOT change)
- `app/(auth)/login` · `signup` — brand SVG hex fills (Google/Facebook logos)
- `components/ui/dialog.tsx` · `sheet.tsx` — `bg-black/10` overlay scrims (ui primitive)
- Header/cart/wishlist/search `bg-white/10`–`bg-white/15` hovers — documented rule (on-primary surfaces)
