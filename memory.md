# Memory — Landing Section Layout Controls (Grid/Carousel + Density + View All)

Last updated: 2026-07-11

## What was built

**Admin-controllable layout per landing section:** each section now has `displayMode` (`grid` | `carousel`) and `columns` (3 | 4 | 5, large-screen density).

- `db/schema/landing-section-schema.ts` — `landingSection` gained `displayMode` (text, default `grid`) + `columns` (integer, default 5).
- `drizzle/0016_steep_ultimo.sql` — migration generated + applied via `npm run db:migrate`.
- `validation/landing-section.ts` — added `displayMode` enum (`"grid" | "carousel"`) + `columns` (number, 3–5, coerced).
- `db/query/landing-sections.ts` — `LandingSectionPublic` + `LandingSectionWithMeta` now include `displayMode`/`columns`; `getActiveLandingSections` passes them through.
- `actions/landing-sections.ts` — `createLandingSection`/`updateLandingSection` persist both fields.
- `components/admin/landing-sections/landing-section-form.tsx` — new **Layout** group (Grid/Carousel toggle + "Products per row" Select 3/4/5), on both Manual and Rule tabs; state `displayMode`/`columns` + props `displayMode`/`columns`.
- `components/root/landing-section-rows.tsx` (server) — header now `flex items-end justify-between` with lightweight **"View all"** `Link href="/shop"` on the right; renders grid (density from `columns`, mobile 2 / tablet 3 fixed) or delegates to carousel.
- `components/root/landing-section-carousel.tsx` (new, `"use client"`) — shadcn `Carousel`/embla, arrows-only (`CarouselPrevious`/`CarouselNext`), no autoplay, no dots; `CarouselItem` basis `basis-1/2 sm:basis-1/3 lg:basis-1/{3|4|5}` via static `itemBasis` map.
- `app/admin/landing-sections/[id]/edit/page.tsx` — seeds `displayMode`/`columns` defaults into the form.
- `components/admin/landing-sections/landing-sections-workspace.tsx` — Type cell shows layout hint (`3-col` / `Carousel`).
- `context/ui-registry.md` — updated form layout fields + LandingSectionRows entry; added LandingSectionCarousel entry (via `/imprint`).

(Previous session's Hot Picks / Shop filter hardening from 2026-07-10 remains in the codebase, unchanged this session.)

## Decisions made

- Column density maps to **static** Tailwind class strings (`lg:grid-cols-3/4/5`, `lg:basis-1/3/4/5`) via lookup maps — Tailwind cannot emit dynamically-concatenated class names, so never build `lg:grid-cols-${n}`.
- Mobile always 2-up, tablet always 3-up; only large-screen density changes with `columns` — grid and carousel share this rule so the two modes look interchangeable.
- "View all" is intentionally a lightweight `/shop` link (no deep-linking into the section's category/brand filters) — noted as a future enhancement, out of scope.
- Carousel keeps `LandingSectionRows` a server component; only the carousel leaf is `"use client"`.

## Problems solved

- Tailwind dynamic class gotcha re-encountered and re-solved with static lookup maps (same pattern already used for grid density elsewhere — consistency enforced via `/imprint`).

## Current state

- Feature complete and verified: `npm run db:migrate` applied successfully; `npx tsc --noEmit` = 0 errors; `npm run lint` = 1 error + 24 warnings (identical to pre-change baseline). The 1 error is the **pre-existing** `product-picker-dialog.tsx` setState-in-effect issue — no new lint issues from this feature.
- Not yet manually verified in a browser: home-page carousel swipe + grid density rendering, and admin create/edit persistence of layout fields.

## Next session starts with

Run `/remember restore` to pick up context. Then manually verify on the home page: (1) carousel mode swipes with arrows and no autoplay/dots, (2) grid density 3/4/5 matches at large screens, (3) admin create/edit persists `displayMode` + `columns`. If arrows clip at `-left-12`/`-right-12` inside the `max-w-7xl px-4` wrapper on small screens, nudge section padding or arrow offset.

## Open questions

- Should "View all" eventually deep-link into the section's rule filters (category/brand/min/max discount)? Currently just `/shop`.
- Whether the pre-existing `product-picker-dialog.tsx` lint error should be fixed (setState in effect) — separate from this feature.
