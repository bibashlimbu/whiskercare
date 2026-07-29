# UI Rules

## Hydration Safety
- Any client component that reads from an external store (localStorage, session, etc.) must use `useSyncExternalStore` with a `getServerSnapshot` that returns a safe default
- Badges with dynamic counts must be conditionally rendered (`{count > 0 && <Badge>…}`) — never render the badge element with "0" text and hide it with CSS
- Server-side session checks use `auth.api.getSession({ headers: await headers() })` — never use `useSession()` in server components

## Variant-Linked Images
- `ProductPageClient` owns `selectedVariantId` state and passes it to both gallery and detail panel
- Image filtering: when variant selected → show images matching that variantId + general (null variantId) images; if variant has 0 linked images → fall back to all general images
- The gallery component itself does NOT filter — all filtering happens in the parent

## Image Placeholder Pattern
- When a product/variant image is missing, use `bg-muted` container with `ImageIcon` from lucide-react in `text-muted-foreground/30`
- Never use emoji or hardcoded fallback text for image placeholders
- Applies to: cart drawer item thumbnails, product image gallery empty state, any future image placeholder

## Shared Navigation Logic
- `lib/navigation-data.ts` was DELETED — navigation is DB-backed via `getPublicNavigation(): PublicNavItem[]` from `db/query/navigation.ts`
- Both `header.tsx` and `mobile-nav.tsx` consume the `PublicNavItem` type from `getPublicNavigation()` — never duplicate navigation logic or read the category tree directly
- `nav_item` table drives all menu structure: `columnGroup` groups children into mega-menu columns, `badge`/`isNew` adorn links, `page`/`external`/`category` item types
- Admin edits navigation through the nav editor (`/admin/navigation`) → `nav-editor-panel.tsx` → `actions/navigation.ts`; seed via `npm run db:seed:nav`

## Carousel Seed State
- shadcn `Carousel` component must call `onSelect(api)` on mount to seed initial `canScrollPrev`/`canScrollNext` state
- Use `requestAnimationFrame(() => onSelect(api))` inside the `useEffect` that registers embla listeners — calling setState synchronously in an effect body triggers React Compiler warnings
- Without this seed call, arrow buttons appear disabled until the first slide change

## Validation
- All admin server actions must validate input with Zod before any DB operation
- Use `schema.safeParse(input)` for creates, `schema.partial().safeParse(input)` for partial updates
- Return `{ success: false, message: formatZodError(error) }` on failure — never `throw new Error(...)`; hero carousel actions were fixed to match this (previously threw, now return the consistent shape)
- `bookingLoggedInSchema` (validation/services.ts) is the guest/logged-in switch point: for logged-in users it validates ONLY `petName` + `notes` (no guest contact fields); for guests it validates `guestName`/`guestEmail`/`guestPhone` too. The resolver is swapped per `isGuest`, never trust a client-supplied `userId`

## Tailwind Token Validation
- Never use invalid Tailwind tokens like `bg-primary-background` — always use the correct design system tokens (`bg-primary-foreground`, `bg-background`, etc.)
- The token `bg-primary-foreground` is the correct choice for active indicators on primary-colored backgrounds (e.g., header nav underline)
