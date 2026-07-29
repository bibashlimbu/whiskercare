# Progress Tracker

> **2026-07-11** — Admin-managed navigation menu system (schema, seed, query, actions, admin UI, public header integration)

## Admin-Managed Navigation Menu — Complete ✅ (2026-07-11)

### What was built
- **`db/schema/navigation-schema.ts`** — Self-referencing `nav_item` table (text IDs matching project convention, FK to `category.id`, `ON DELETE CASCADE` for children, `ON DELETE SET NULL` for category refs). Indexed on `(parent_id, position)`.
- **`db/query/navigation.ts`** — `getPublicNavigation()` returns `PublicNavItem[]` (cached, `cacheLife("hours")`, `cacheTag("navigation")`); `getAdminNavigation()` returns `AdminNavItem[]` with raw fields. Left-joins category for href resolution; skips dangling category refs; groups children by `columnGroup`.
- **`actions/navigation.ts`** — `createNavItem`, `updateNavItem`, `deleteNavItem` (cascade), `reorderNavItems` (transactional, scoped per sibling group), `toggleNavItemActive`, `countNavItemChildren`. All admin-guarded via `requireAdmin()`, all `revalidateTag("navigation", "max")`.
- **`validation/navigation.ts`** — `navItemSchema` with `superRefine` for linkType cross-field validation (category→categoryId required, page/external→customUrl required, external URL must start with `http`).
- **`db/seed/nav-item-seed.ts`** — Idempotent seed (skips if `nav_item` already has rows). Builds from existing category tree: "Shop" page-type item at position 0, root categories as top-level category-type items, subcategories grouped as `columnGroup` children. Added `npm run db:seed:nav` script.
- **`app/admin/navigation/page.tsx`** — Server Component page fetching `getAdminNavigation()` + `getAllCategoriesFlat()`.
- **`components/admin/navigation/nav-workspace.tsx`** — Split-view client workspace with expandable top-level items, nested children, programmatic delete dialog with fresh child count.
- **`components/admin/navigation/nav-editor-panel.tsx`** — react-hook-form + zodResolver form with conditional fields (category/page/external), column group, badge, active toggle, move up/down, delete via ConfirmDeleteDialog.
- **`app/(root)/layout.tsx`** — Swapped `getActiveCategoryTree()` → `getPublicNavigation()`, passes `navItems` to `<Header>`.
- **`components/root/layout/header.tsx`** — Consumes `PublicNavItem[]`; renders plain links for items with no columns, mega-menu dropdowns for items with columns. External links open in new tab. Badge pills inline. No hardcoded "Shop" prepend.
- **`components/root/layout/mobile-nav.tsx`** — Consumes `PublicNavItem[]` instead of `CategoryNode[]`. Same column/child rendering pattern.
- **`lib/navigation-data.ts`** — Deleted. No code imports remained; only documentation references.
- **`db/schema/index.ts`** — Added `export * from "./navigation-schema"`.
- **`validation/index.ts`** — Added `navItemSchema` export.
- **`package.json`** — Added `db:seed:nav` script.

### Files created
| File | Purpose |
|------|---------|
| `db/schema/navigation-schema.ts` | `nav_item` table + relations |
| `db/query/navigation.ts` | `getPublicNavigation()` + `getAdminNavigation()` |
| `actions/navigation.ts` | CRUD + reorder + toggle + countChildren |
| `validation/navigation.ts` | `navItemSchema` with cross-field superRefine |
| `db/seed/nav-item-seed.ts` | Idempotent seed from category tree |
| `app/admin/navigation/page.tsx` | Server Component admin page |
| `components/admin/navigation/nav-workspace.tsx` | Split-view admin workspace |
| `components/admin/navigation/nav-editor-panel.tsx` | Form editor panel |

### Files changed
| File | Change |
|------|--------|
| `db/schema/index.ts` | Added `navigation-schema` export |
| `validation/index.ts` | Added `navItemSchema` export |
| `package.json` | Added `db:seed:nav` script |
| `app/(root)/layout.tsx` | `getActiveCategoryTree()` → `getPublicNavigation()` |
| `components/root/layout/header.tsx` | Consumes `PublicNavItem[]`; no hardcoded "Shop" |
| `components/root/layout/mobile-nav.tsx` | Consumes `PublicNavItem[]` |
| `drizzle/0018_fearless_mandrill.sql` | Migration: `nav_item` table |

### Files deleted
| File | Reason |
|------|--------|
| `lib/navigation-data.ts` | Replaced by `getPublicNavigation()`; grep confirmed zero code imports |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — baseline unchanged (1 pre-existing error in `product-picker-dialog.tsx`)
- `npm run db:seed:nav` — seeded 33 nav items (Shop + 6 top-level + 26 children); re-run skips (idempotent)

## Nav Dropdown Shop Filter — Complete ✅ (2026-07-11)

### What was built
- **`lib/navigation-data.ts` — `buildNavItems`**: All dropdown hrefs now point to `/shop?category=<slug>` (leaf slugs, child slugs, root slugs, featured) instead of non-existent `/cats/...` paths
- **`db/query/products.ts` — `getFilteredProducts`**: Category filter now resolves a slug to its category ID **plus all descendant IDs** (BFS over the flat category tree), so `/shop?category=dogs` returns all dog products (not just those directly tagged). Unknown slug → 0 results. Replaces the broken `like slug + "/%"` prefix match (flat slugs never contain `/`)
- **`app/(root)/shop/page.tsx`**: Accepts `category` searchParam, passes `categorySlug` to `getFilteredProducts` and to `ProductListing` (with `categoryAsQuery` flag); heading shows category name when filtered; `filterKey` includes category for clean remounts
- **`components/root/product-listing.tsx`**: Added `categoryAsQuery?: boolean` prop. When true, `buildUrl` keeps base `/shop` and carries category as a `?category=` query param (not switching to `/categories/...`). `handleCategoryClick` and `clearFilters` both correctly add/remove the category param in query mode. Existing category-page behavior (`/categories/[slug]`) unchanged (no prop passed from that page)

### Files changed
| File | Change |
|------|--------|
| `lib/navigation-data.ts` | `buildNavItems` hrefs → `/shop?category=${slug}` |
| `db/query/products.ts` | Descendant-aware `getCategorySlugDescendantIds` helper; replaced `categorySlug` filter block; removed unused `like` import |
| `app/(root)/shop/page.tsx` | `category` searchParam; pass `categorySlug` + `categoryAsQuery` to ProductListing |
| `components/root/product-listing.tsx` | `categoryAsQuery` prop; `buildUrl` query-mode; `handleCategoryClick` query-mode; `clearFilters` clears category |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — baseline unchanged

## Nav Trigger Open-State Contrast Fix — Complete ✅ (2026-07-11)

## Nav Create Dialog — Complete ✅ (2026-07-11)

### What was built
- **`components/admin/navigation/nav-item-form-fields.tsx`** — Shared form fields component extracted from `NavEditorPanel`. Renders label, linkType (with cross-field clearing on change), conditional categoryId/customUrl, columnGroup, badge, and isActive toggle (when `isTopLevel`). Used by both the editor panel and the create dialog to avoid field-rendering duplication.
- **`components/admin/navigation/nav-item-create-dialog.tsx`** — Dialog component with full form (react-hook-form + zodResolver + navItemSchema). Opens with all input fields + Add/Cancel buttons. Accepts `parentId` (null for top-level, selected item ID for sub-items). On submit: validates via zodResolver, calls `createNavItem`, auto-selects new top-level item, refreshes list for sub-items. Shows inline validation errors instead of silently creating with defaults.

### What changed
- **`components/admin/navigation/nav-editor-panel.tsx`** — Replaced inline field JSX (label, linkType, category, url, columnGroup, badge, isActive toggle) with `<NavItemFormFields>`. Removed unused `onToggleActive` prop (active toggle now renders in `NavItemFormFields` directly when `isTopLevel`).
- **`components/admin/navigation/nav-workspace.tsx`** — Removed instant-create `handleAddItem` and `handleAddChild` functions. Replaced with dialog state (`createOpen`, `createParentId`). "Add item" button opens dialog with `parentId: null`. "Add sub-item" button opens dialog with `parentId: selectedItem.id`. Removed unused `handleToggleActive` and `toggleNavItemActive` import. Rendered `<NavItemCreateDialog>` at component bottom.

### Files created
| File | Purpose |
|------|---------|
| `components/admin/navigation/nav-item-form-fields.tsx` | Shared form fields for editor + create dialog |
| `components/admin/navigation/nav-item-create-dialog.tsx` | Create dialog with full form + Add/Cancel buttons |

### Files changed
| File | Change |
|------|--------|
| `components/admin/navigation/nav-editor-panel.tsx` | Fields → `<NavItemFormFields>`; removed `onToggleActive` prop |
| `components/admin/navigation/nav-workspace.tsx` | Removed instant-create + toggleActive; added dialog state + render; wired buttons |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — baseline unchanged (26 problems: 1 pre-existing error in `product-picker-dialog.tsx`, 25 pre-existing warnings)

## Nav Editor Bug Fixes + Add Item — Complete ✅ (2026-07-11)

### What was fixed
1. **Save target resolution** (`nav-workspace.tsx:152`): `handleSaveItem` resolved `targetId` using `editTarget || editChildTarget?.parent` — always returned parent id for child edits (the parent was selected, not the child). Changed priority to `editChildTarget?.child.id ?? editTarget?.id ?? selectedItem?.id`. Added optimistic state refresh after save (`setSelectedItem`/`setEditChildTarget` with `result.navItem`) plus `router.refresh()`.
2. **Stale child-edit guard removed** (`actions/navigation.ts:114-119`): `updateNavItem` had `if (existing.parentId) { return { success: false, message: "Cannot edit sub-items directly..." } }` — blocked ALL child saves. Deleted. The merge + `navItemSchema.safeParse` re-validation already handles child fields correctly.
3. **`editingItem` for child edits** (`nav-workspace.tsx:237-239`): Changed from `{ ...editChildTarget.parent, children: [editChildTarget.child] }` (showed parent data) to `{ ...editChildTarget.child, parentId: editChildTarget.parent.id }` (shows child's actual data, injects parentId for the form).
4. **LinkType cross-field clearing** (`nav-editor-panel.tsx:131`): `linkType` Select `onValueChange` now clears the incompatible cross-field: switching to category → `form.setValue("customUrl", null)`, switching to page/external → `form.setValue("categoryId", null)`. Prevents silent `zodResolver` failure from stale hidden-field values.

### What was added
- **"Add item" button** (`nav-workspace.tsx`): Top-level nav item creation. Button placed in the page header (top-right end of `justify-between` flex row alongside title). `handleAddItem` creates item with `parentId: null`, `linkType: "page"`, `customUrl: "/new-item"` — valid default that passes `navItemSchema`. Item is auto-selected after creation. `PlusIcon` added to lucide-react imports.
- **`handleAddChild` defaults fixed**: Changed from `linkType: "category"` (no `categoryId` → `navItemSchema` superRefine fails) to `linkType: "page"`, `customUrl: "/new-item"` (valid, passes validation on open).

### Files changed
| File | Change |
|------|--------|
| `components/admin/navigation/nav-workspace.tsx` | Fixed `handleSaveItem` target resolution + optimistic refresh; fixed `editingItem` for children; added `handleAddItem` + "Add item" button; fixed `handleAddChild` defaults; added `PlusIcon` import |
| `components/admin/navigation/nav-editor-panel.tsx` | Added `linkType` `onValueChange` cross-field clearing (category ↔ page/external) |
| `actions/navigation.ts` | Removed stale `existing.parentId` guard from `updateNavItem` |

### Verification
- Browser-tested: top-level save (Shop → Shop Updated → persisted), child save (Dry Food → Dry Food Updated → persisted), linkType switch (category child → page → saved with `customUrl`, `categoryId: null`), "Add item" (top-level created + auto-selected), "Add sub-item" (child created under Dogs, count 18→19). Test data cleaned up via DB.

## Cart Quantity Bug Fixes — Complete ✅ (2026-07-04)

### Root cause
`getDbCart()` in `actions/cart.ts` was querying `cartItem` without `.where(eq(cartItem.cartId, existingCart.id))`, which returned cart items from ALL users' carts instead of only the current user's cart. Every `addToCart` appeared to add +1 extra because the count was inflated by other users' items.

### Fixes applied
- **`actions/cart.ts` — `getDbCart`**: Added `.where(eq(cartItem.cartId, existingCart.id))` — the +1-every-add root cause
- **`actions/cart.ts` — `syncGuestCartWithDb`**: Changed from merge (add quantities) to replace (delete existing DB items then bulk-insert guest items) so logout→login doesn't double quantities
- **`actions/cart.ts` — `addToDbCart`**: Reverted from `ON CONFLICT DO UPDATE` back to SELECT-then-INSERT/UPDATE (unique index couldn't detect null variantId duplicates)
- **`cart-context.tsx` — Guest `addItem`**: Directly updates `items` state via `addToGuestCart` + `enrichGuestCartItems` instead of relying on `cart-updated` event
- **`cart-context.tsx` — Logout persistence**: When `user?.id` transitions from non-null to null, saves current DB items to guest cart (localStorage) so cart survives logout
- **Drizzle unique index**: Created `cartItem_cartId_productId_variantId_idx` in the database (existed in schema since snapshot 0009 but was never migrated) via one-shot script

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 errors (pre-existing warnings only)

## Wishlist Badge Button — Complete ✅ (2026-07-04)

### What was built
- **`components/root/wishlist-badge-button.tsx`** — New component: heart icon with wishlist count badge, wrapped in tooltip, SSR-safe via `useSyncExternalStore`, matching cart badge visual style
- **`components/root/layout/header.tsx`** — Replaced generic Wishlist `actionLinks` mapping with `<WishlistBadgeButton />` so the header icon now shows a live count

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 errors (pre-existing warnings only)

## Next.js MCP Server - Enabled

### What was configured
- **MCP bridge config** (`.mcp.json`) - already configured with `next-devtools` using `npx -y next-devtools-mcp@latest`
- **Codex runtime config** (`.codex/config.toml`) - added Windows environment variables and a longer startup timeout for reliable MCP startup
- **Agent instructions** (`AGENTS.md`) - added reminder to call the `next-devtools` MCP `init` tool before Next.js code changes when the server is available

### Verification
- Local binary exists at `node_modules/.bin/next-devtools-mcp.cmd`
- Port `3000` is currently listening
- `http://localhost:3000/_next/mcp` responds with `406 Not Acceptable` to a plain GET, which confirms the endpoint exists and expects MCP protocol requests

## Header Component — Complete ✅ (v3 — Primary Background)

### What was built
- **Header** (`components/root/header.tsx`) — Premium header with primary background, white text, and brand-accented elements
- **SearchBar** (`components/root/search-bar.tsx`) — Search with white/primary text colors in primary context (fixed nested input styling by directly utilizing cmdk CommandPrimitive.Input)
- **MobileNav** (`components/root/mobile-nav.tsx`) — Slide-out nav with primary-colored icons and badges

### Primary background design
- **Header background**: `bg-primary text-primary-foreground`
- **Accent bar**: `h-1 bg-primary-foreground/20`
- **Nav bar zone**: `bg-primary-foreground/5 border-t border-primary-foreground/20`
- **Nav bar visibility**: `hidden md:block` — hidden on mobile (<768px) to avoid horizontal overflow; mobile nav handled by `MobileNav` slide-out
- **Text colors**: Primary foreground for headings, `primary-foreground/80` for secondary, `primary-foreground/60` for muted
- **Icons**: `text-primary-foreground/60` base, `text-primary-foreground` on hover
- **Cart button**: `variant="ghost"` to match other action icons
- **Active indicator**: `after:h-0.5 after:bg-primary-foreground`
- **Nav trigger open state**: `hover:bg-primary focus:bg-primary data-open:bg-primary data-popup-open:bg-primary data-[state=open]:bg-primary` — solid brand-orange chip on interaction, keeps `text-primary-foreground` (cream) readable; `bg-white/10` lightened the orange too much against the white dropdown, making the label vanish
- **Nav trigger / link hover** (top-level on primary bg): `hover:bg-white/10 hover:text-primary-foreground` — uses white overlay for visibility against the dark amber header
- **Action icon hover**: `hover:bg-white/15 hover:text-primary-foreground`
- **Mega-menu link hover** (on light dropdown): `hover:bg-muted/50 hover:text-foreground`
- **Mega-menu**: `bg-background` for dropdown content, configured with `viewport={false}` to align directly under the active trigger button

### Key visual elements
- **Gradient accent bar**: `bg-gradient-to-r from-primary/80 via-primary to-primary/80`
- **Brand name**: "WhiskerCare" in `text-primary-foreground` with `tracking-tight`
- **Category icons**: `text-primary` in `bg-primary/10` containers
- **NEW badges**: `Badge variant="secondary"` for contrast
- **Mega-menu featured cards**: `bg-muted/30` with `text-foreground` title, `text-muted-foreground` description, `text-primary` accent link
- **Column dividers**: `bg-border`
- **Column titles**: `text-muted-foreground`
- **Hover states**: `hover:bg-primary` (nav items, solid orange chip) / `hover:bg-muted/50` (dropdown links) — orange bg keeps cream text readable against the white dropdown; `bg-white/10` had been lightening it too much

### Components installed
- `navigation-menu` — Mega-menu dropdowns
- `command` — Search suggestions
- `sheet` — Mobile navigation drawer
- `badge` — "NEW" badges and cart count
- `separator` — Visual dividers

### Files created/modified
- `components/root/header.tsx` — Redesigned with primary background; mobile responsive fix (hidden nav bar <md); hover colors tuned for visibility
- `components/root/search-bar.tsx` — Updated for primary bg context
- `components/root/mobile-nav.tsx` — Updated for primary bg context
- `components/root/navbar.tsx` — Deleted
- `lib/navigation-data.ts` — Enhanced with featured items and isNew badges
- `app/layout.tsx` — Modified
- `app/page.tsx` — Modified

## Hero Carousel — Complete ✅ (Responsive hero with overlay copy)

### What was built
- **HeroCarousel** (`components/root/hero-carousel.tsx`) — Full-width image carousel with auto-play, responsive images per breakpoint, overlay copy, and CTA content

### Design
- **Container**: Full-width with fixed responsive height (`h-[260px] md:h-[380px] lg:h-[500px]`)
- **Image handling**: Two `fill object-cover` images per slide — mobile variant (`lg:hidden`) and desktop variant (`hidden lg:block`)
- **Overlay content**: Optional eyebrow, title, subtitle, and CTA rendered over the image when slide content exists
- **Slides**: 3 slides (was 4) — matched to current file set

### Navigation
- **Auto-play**: 5-second interval by default, with user pause/resume control and hover/focus pause
- **Carousel arrows**: `rounded-full bg-black/40 backdrop-blur-sm` — hidden on mobile, `opacity-0 group-hover:opacity-100` on desktop
- **Dot indicators**: Bottom-center, `bg-primary` (active pill), `bg-white/50` (inactive circle)
- **Loop**: Enabled via Embla `loop: true`

### Responsive images
- Mobile/tablet (< 1024px): `/herobg/herobgmob-{n}.webp`
- Desktop (>= 1024px): `/herobg/herobg-{n}.webp`

## Authentication & Database — Partial ⏳

### What's wired

| Layer | Files | Status |
|-------|-------|--------|
| **Drizzle ORM config** | `drizzle.config.ts` | PostgreSQL dialect, schema at `db/schema/index.ts`, output to `./drizzle` |
| **DB connection** | `db/index.ts` | Drizzle instance via `drizzle-orm/node-postgres`, reads `DATABASE_URL`, SSL enabled |
| **Auth schema** | `db/schema/auth-schema.ts` | 4 tables: `user`, `session`, `account`, `verification` with FK relations and indexes |
| **Relations** | `db/schema/auth-schema.ts` | `user → sessions` (has many), `user → accounts` (has many), `session → user` (belongs to), `account → user` (belongs to) |
| **Migration** | `drizzle/0000_orange_maddog.sql` | Initial migration generated (not yet applied to DB) |
| **Better Auth server** | `lib/auth.ts` | `betterAuth()` with `drizzleAdapter(db, { provider: "pg" })` — `emailAndPassword` enabled, `nextCookies()` plugin active |
| **Better Auth client** | `lib/auth-client.ts` | `createAuthClient({ baseURL: "http://localhost:3000" })` |
| **Auth API route** | `app/api/auth/[...all]/route.ts` | `POST` and `GET` via `toNextJsHandler(auth)` |
| **Environment** | `.env` | `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` configured |
| **User role** | `db/schema/auth-schema.ts` | `role` column (`text, default "user", not null`) added to `user` table |
| **Migration** | `drizzle/0001_nappy_la_nuit.sql` | Adds `role` column to `user` table (generated, not yet applied) |
| **Admin sign-in action** | `actions/sign-in.ts` | Server action (`"use server"`) — calls `auth.api.signInEmail()`, uses `redirect()` on success (server-side redirect ensures cookies are set before navigation) |
| **Route protection** | `proxy.ts` | Next.js 16 proxy — checks session on `/admin/:path*` and `/user/:path*`, verifies role, redirects unauthorized users |
| **Admin seed** | `db/seed/admin-seed.ts` | Uses Drizzle directly + `@better-auth/utils/password` hasher — inserts user + account records with `role: "admin"` and `providerId: "credential"` |
| **Logout** | `components/admin/layout/nav-user.tsx` | Calls `authClient.signOut()` with redirect to `/login` |

### Header avatar dropdown
- **Avatar dropdown** (`components/root/layout/header.tsx`) â€” Added a controlled avatar menu for signed-in users
- **Menu items** â€” Manage Account, My Orders, My Wishlist, My Reviews
- **Logout** â€” Uses `authClient.signOut()` and redirects to `/login`
- **Interaction** â€” Hover or click on the avatar opens the dropdown; pointer transitions are preserved so the menu does not close too early

### Gaps / Not yet functional

| Gap | Details |
|-----|---------|
| **Auth not in public header** | Header's "Login" button does not check session state or show user info |
| **NavUser disabled in sidebar** | `<NavUser>` is commented out in `AppSidebar`; `useSession()` import is commented out |
| **No business tables** | Only auth schema exists — no products, categories, orders, cart items, etc. |

### Dependencies installed
- `better-auth` ^1.6.20
- `@better-auth/utils` (bundled, for password hashing)
- `drizzle-orm` ^0.45.2
- `drizzle-kit` ^0.31.10 (dev)
- `pg` ^8.22.0
- `@types/pg` ^8.20.0 (dev)
- `dotenv` ^17.4.2
- `tsx` ^4.22.4 (dev)

### Files created/modified
- `proxy.ts` — Next.js 16 proxy for role-based route protection (`/admin` → admin, `/user` → user)
- `app/(root)/login/page.tsx` — Login page with role-based redirect (`/admin/dashboard` or `/user/dashboard`)
- `db/schema/auth-schema.ts` — Added `role` column to `user` table
- `db/seed/admin-seed.ts` — Admin seed script using Drizzle + `@better-auth/utils/password` hasher
- `db/index.ts` — Made SSL conditional via `DB_SSL` env var (defaults to false for local dev)
- `.env` — Added `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`
- `package.json` — Added `seed:admin` script
- `drizzle/0001_nappy_la_nuit.sql` — Migration for `role` column
- `actions/sign-in.ts` — Server action for sign-in with server-side redirect
- `app/(auth)/login/page.tsx` — Login page with role-based redirect (admin → `/admin/dashboard`, user → `/user/dashboard`)

### Migrations applied & seed run
- ✅ `npx drizzle-kit push` — applied all schema migrations to local PostgreSQL
- ✅ `npm run db:seed:admin` — created admin user (`admin@whiskercare.com`)
- ✅ `proxy.ts` — route protection active: `/admin/:path*` requires admin role, `/user/:path*` requires user role

## Business Domain Schema — Complete ✅ (Core: Categories, Brands, Products)

### What was built
- **`db/schema/product-schema.ts`** — Full product domain schema with:

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `category` | Self-referencing hierarchy (pet type → subcategory → leaf) | `id`, `name`, `slug`, `parent_id` (FK self), `sort_order`, `is_active` |
| `brand` | Product brands | `id`, `name`, `slug`, `logo`, `website`, `is_active` |
| `product` | Main product entity | `base_price`, `sale_price`, `currency`, `brand_id` (FK), `sku`, `weight`, `stock_quantity`, `is_featured`, SEO fields |
| `product_variant` | Size/weight/flavor variants | `price`, `sale_price`, `sku`, `stock_quantity`, `sort_order` |
| `product_image` | Multiple images per product | `url`, `alt`, `sort_order`, `is_primary` |
| `product_category` | Many-to-many join | `product_id` + `category_id` (composite unique) |

### Design decisions
- **Self-referencing category** — Single `category` table with `parent_id` FK allows N-level nesting (e.g., Dogs → Food → Dry Food). Avoids separate `subcategory` table.
- **`numeric(10,2)` pricing** — Both `base_price` and `sale_price` on products and variants for discount support.
- **`is_featured` on product** — Enables admin-curated product spotlights without a separate join table.
- **`currency` default `INR`** — Matches Zigly's Indian market; can be extended later.
- **`onDelete` behavior** — Brand → `set null`, child tables → `cascade`, category parent → `set null`.
- **Drizzle relations** — Fully wired for type-safe queries with `findMany`, includes, etc.

### Migration
- `drizzle/0006_stiff_daimon_hellstrom.sql` — Adds self-referential FK on `category.parent_id`
- ✅ Pushed and applied to local PostgreSQL

## Home Page Category Section — Complete ✅

### What was built
- **`db/query/category.ts`** — Query function `getRootCategories()` that fetches active root-level categories from the `category` table ordered by `sort_order`
- **`components/root/category-section.tsx`** — Server component that receives DB-driven categories and renders a responsive grid of icon cards
- **`app/(root)/page.tsx`** — Fetches categories in parallel with hero carousel via `Promise.all`
- **`db/seed/category-seed.ts`** — Seed script for 6 root categories; idempotent (skips existing slugs)

### Design
- Section sits in `bg-secondary` band (matches page body background)
- Cards use `bg-card` with `border-border` and `rounded-xl`
- Grid: 2 cols mobile, 3 tablet, 6 desktop
- Icon container transitions from `bg-primary/10` to solid `bg-primary` on group hover
- Card lifts `-translate-y-1` with `shadow-md` on hover
- No heading — visual grid is self-explanatory
- Slug→icon mapping in the component (DB stores data, UI maps slugs to lucide icons)
- Falls back to `PawPrintIcon` for unknown slugs
- Returns `null` (renders nothing) when no categories exist

### Database
- 6 root categories seeded: Dogs, Cats, Small Pets, Pharmacy, Vet Care, Grooming
- Categories read from `category` table via Drizzle query
- `constants/categories.ts` deleted — no static data files

## Admin Category Management — Complete ✅ (v2 — Split-View Workspace)

### What was built
- **`app/admin/categories/page.tsx`** — Route entry point, fetches full category tree
- **`components/admin/category/category-workspace.tsx`** — Client workspace with split-view layout (tree sidebar + inline editor panel), matching hero section workspace pattern
- **`components/admin/category/category-tree.tsx`** — Recursive tree with collapsible branches, click-to-select, hover-reveal dropdown actions, and selected state highlighting
- **`components/admin/category/category-editor-panel.tsx`** — Inline editor panel (replaces dialog) with name, slug, description, active toggle, save, add subcategory, and delete actions
- **`actions/category.ts`** — Server actions: `createCategory`, `updateCategory`, `deleteCategory` (guards against deleting parents with children)
- **`db/query/category.ts`** — Added `getCategoryTree()` (builds nested tree in-memory) and `getCategoryById()`
- **`constants/index.ts`** — Categories now a top-level entry in the "Applications" sidebar group (no longer nested under "Home page")
- **`db/seed/category-seed.ts`** — 6 root categories, 13 subcategories, 18 sub-subcategories (3 levels: Dogs → Food → Dry Food)

### Design decisions
- **Split-view workspace** — Matches hero section's `xl:grid-cols-[380px_minmax(0,1fr)]` layout: tree card on left, editor panel on right
- **Inline editor panel** — Category details editor renders inline (not a dialog) when a tree node is selected, matching `HeroSlideEditor` pattern with Card + CardHeader + CardContent layout
- **Click-to-select** — Clicking a tree node selects it and shows its editor on the right; selected node gets `border-primary/50 bg-muted/50` highlight
- **Create via dialog** — "Add category" and "Add subcategory" open a dialog for initial name/slug entry; subsequent editing happens in the inline panel
- **Delete via ConfirmDeleteDialog** — Uses `ConfirmDeleteDialog` wrapper in the editor panel, matching hero section's delete pattern
- **Sidebar independence** — Categories moved from "Pages → Home page" sub-items to a standalone entry in the "Applications" group with `LayersIcon`
- **Empty state** — Right panel shows "No category selected" prompt when no tree node is active
- **Summary stats** — Tree card footer shows Active/Total counts, mirroring hero section's Published/Scheduled/Draft stats

## Product Infrastructure (Incremental) — Complete ✅

### Step 9: Cart & order flow
- **`app/(root)/checkout/page.tsx`** — Auth-guarded checkout page wrapping `CheckoutForm`
- **`components/root/checkout-form.tsx`** — Checkout form with shipping address fields, order summary, place order button
- **`actions/orders.ts`** — `placeOrder` server action with `db.transaction()` for atomic order creation
- **`app/(root)/orders/[id]/confirmation/page.tsx`** — Order confirmation page with success message and order details
- **`app/(user)/dashboard/orders/page.tsx`** — Order history page for logged-in users
- **`db/query/orders.ts`** — Cached read queries: `getOrdersByUserId()`, `getOrderById()`

### Step 10: Shop page
- **`app/(root)/shop/page.tsx`** — All-products listing page with filter sidebar, sort, pagination
- **`components/root/product-listing.tsx`** — Made `categorySlug` optional — when absent uses `/shop` as base path

### Step 11: Image file deletion
- **`lib/upload.ts`** — Added `deleteImageFile(url)` helper that resolves public URL to filesystem path with path traversal protection
- **`actions/upload.ts`** — `deleteUploadedFile(url)` server action for instant client-side file deletion
- Updated `clearValue` handlers in category, brand, hero image upload to call `deleteUploadedFile` immediately
- Updated delete server actions to clean up files from disk: `deleteProduct`, `deleteProductImage`, `deleteBrand`, `deleteCategory`, `deleteHeroCarouselSlide`
- Updated update server actions to delete old files on replace: `updateCategory`, `updateBrand`, `updateHeroCarouselSlide`

### Step 12: Magic UI Lens integration
- **`components/root/product-image-gallery.tsx`** — Wrapped each carousel slide `<img>` with Magic UI `Lens` component for hover magnification
- **`components/root/product-card.tsx`** — Replaced static "Sale" badge with dynamic discount percentage

### Step 13: Variant-first pricing refactor
- **Moved all sellable fields from Product → ProductVariant**: `price`, `salePrice`, `sku`, `stockQuantity`, `weight`, `description`, `shortDescription` are now on `product_variant` only
- **Product** now holds only: `name`, `slug`, `currency`, `isActive`, `isFeatured`, `tags`, SEO fields
- **`drizzle/0004_greedy_onslaught.sql`** — Migration dropping sellable columns from product, adding them to product_variant with rename of `basePrice`/`salePrice` → `price`/`salePrice`
- Updated all layers: schema, query layer (`ProductCard`, `ProductDetail`, `FullProductDetail` types), server actions, admin editor/workspace, product card (shows "From ₹X"), product detail (variant selector reads variant prices), cart, orders
- **Product card** now shows minimum variant price via correlated subquery (`getProductMinPrice`)
- **`getFilteredProducts`** — Price range filter now joins against `product_variant` for min variant price

### Step 14: Hydration-safe cart badge
- **`components/root/cart-drawer.tsx`** — Replaced `useState`/`useEffect` with `useSyncExternalStore`
  - Server snapshot returns `0` (no badge element)
  - Badge conditionally rendered: `{displayCount > 0 && <Badge>…}`
  - Prevents text "0" flash during SSR/hydration

### Step 15: Inline variant editor matches add form
- **`components/admin/products/product-editor-panel.tsx`** — Replaced cramped inline variant inputs with full `Card` grid layout:
  - All fields: price, salePrice, SKU, stockQuantity, weight, sortOrder, shortDescription, description
  - Same grid layout and field set as the "Add variant" dialog

### Step 16: Variant-linked images
- **`db/schema/product-schema.ts`** — Added `variantId: text("variant_id").references(() => productVariant.id, { onDelete: "set null" })` to `product_image` table with index
- **`drizzle/0005_abnormal_drax.sql`** — Migration adding `variantId` column, FK constraint, and index to `product_image`
- **Drizzle relations** — Added `variant` on `productImage`, `images` on `productVariant`
- **`db/query/products.ts`** — `ProductDetail` and `FullProductDetail` image types include `variantId`; queries select `productImage.variantId`
- **`components/root/product-page-client.tsx`** — New wrapper component:
  - Manages `selectedVariantId` state
  - Filters images: when variant selected → show variant-specific + general (null variantId) images
  - Falls back to general images if selected variant has no linked images
  - Passes `onVariantChange` callback to `ProductDetailClient`
- **`components/root/product-image-gallery.tsx`** — `ProductImage` type now accepts optional `variantId` (no behavioral change needed — filtering happens in parent)
- **`components/admin/products/product-editor-panel.tsx`** — Each image row has `<Select>` dropdown to link to a variant (options: "General" + all variants), calls `updateProductImageVariant` server action immediately
- **`actions/products.ts`** — Added `updateProductImageVariant(imageId, variantId)` server action; `FullProductDetail` type includes `variantId` on images
- **`app/(root)/products/[slug]/page.tsx`** — Uses `ProductPageClient` wrapper; no longer imports `Badge` or renders `ProductImageGallery` directly

### Step 17: Zod validation layer
- **`validation/index.ts`** — New file with all Zod schemas:
  - `productSchema` — name (1-255), slug pattern, currency enum (INR/NPR/USD/EUR/GBP)
  - `variantSchema` — price ≥ 0, salePrice nullable ≥ 0, stock ≥ 0, weight ≥ 0
  - `categorySchema` — name (1-100), slug pattern
  - `brandSchema` — name (1-100), slug pattern, website optional URL
  - `heroCarouselSlideSchema` — title optional, href optional, status enum
  - `heroCarouselSettingsSchema` — autoplay boolean, intervalMs number, loop boolean, arrows boolean, dots boolean
  - `formatZodError(err)` — helper that formats Zod errors as `"field: detail; field: detail"`
- **Integrated into `actions/products.ts`** — `createProduct`, `updateProduct`, `createVariant`, `updateVariant` all validate with `.safeParse()`
- **Integrated into `actions/category.ts`** — `createCategory`, `updateCategory` validate
- **Integrated into `actions/brands.ts`** — `createBrand`, `updateBrand` validate
- **Integrated into `actions/hero-carousel.ts`** — `createHeroCarouselSlide`, `updateHeroCarouselSlide`, `updateHeroCarouselSettings`, `reorderHeroCarouselSlides` validate with `.safeParse()` (initially threw errors — fixed in Step 18 to return consistent `{ success, message }`)

### Step 18: Client-side form validation (react-hook-form + shadcn Form + validation file split)
- **Installed deps**: `react-hook-form`, `@hookform/resolvers` (npm)
- **`components/ui/form.tsx`** — Manually created shadcn `Form` component (Form, FormField, FormItem, FormLabel, FormControl, FormDescription, FormMessage, useFormField)
- **`BrandEditorPanel`** — `useForm` with `zodResolver(brandSchema)`, FormField wrappers for all fields (name, slug, logo, description, website, isActive, showOnHome)
- **`BrandWorkspace` create dialog** — `useForm` with `zodResolver(brandSchema)`, FormField wrappers; removed draft/onChange pattern in favor of form-owned state
- **`CategoryEditorPanel`** — `useForm` with `zodResolver(categorySchema)`, FormField wrappers for all fields (name, slug, description, image, isActive, showOnHome)
- **`CategoryWorkspace` create dialog** — `useForm` with `zodResolver(categorySchema)`, FormField wrappers; removed draft/onChange pattern
- **`ProductWorkspace` create dialog** — `useForm` with `zodResolver(productSchema)`, FormField wrappers (name, slug, brand)
- **`HeroSlideEditor`** — `useForm` with `zodResolver(heroCarouselSlideSchema)`, FormField wrappers for all slide fields (title, subtitle, eyebrow, status, publishAt, href, ctaLabel, desktopImage, mobileImage)

### Step 18b: Validation file split into domain modules
- **`validation/index.ts`** — Now only exports `formatZodError`, `slugRegex`, `categorySlugRegex`, `priceRegex`, and re-exports from sub-modules
- **`validation/product.ts`** — `productSchema`, `variantSchema`
- **`validation/category.ts`** — `categorySchema`
- **`validation/brand.ts`** — `brandSchema`
- **`validation/hero-carousel.ts`** — `heroCarouselSlideSchema`, `heroCarouselSettingsSchema`
- All existing imports from `@/validation` continue to work (index.ts re-exports everything)

### Step 18c: Product variant client-side Zod validation
- **`components/admin/products/product-editor-panel.tsx`** — Added `variantSchema.safeParse()` validation to:
  - `handleAddVariant` — validates all add-variant form fields before calling `createVariant`
  - `handleSaveVariant` — validates inline-edited variant data before calling `updateVariant`
- Validation errors display via toast using `formatZodError` helper

### Step 18d: Hero carousel server action consistency fix
- **`actions/hero-carousel.ts`** — Changed `createHeroCarouselSlide` and `updateHeroCarouselSlide` from `throw new Error()` to returning `{ success: false, message }` on validation failure; success returns `{ success: true, item: slide }` instead of raw object
- **`hero-section-workspace.tsx`** — Updated callers to check `result.success` instead of using try/catch for validation errors; auth errors now properly handled (previously silently accepted as success)

### Key design decisions (new)
- **Variant-first pricing**: Customer buys a product variant, not the product — variant holds all selling data
- **Variant-linked images**: `product_image.variantId` nullable FK — general images always shown, variant-specific images shown only when that variant is selected; falls back to general if variant has none linked
- **Zod validation before DB operations**: Every admin server action validates with `.safeParse()` before touching DB; updates use `.partial()`
- **Same Zod schemas for client + server**: `react-hook-form` + `zodResolver` wraps the same Zod schemas on the client; shadcn `Form` components display errors inline
- **Editor panels own form state**: Each editor panel owns its `useForm` instance, initializes via `form.reset()` on prop change, validates on submit via `form.handleSubmit()`, calls parent's `onSave` with validated values
- **Create dialogs own form state**: Workspace create dialogs use their own `useForm` — removed the `draft`/`onChange` pattern entirely in favor of form-owned state
- **Hydration-safe pattern**: `useSyncExternalStore` + conditional rendering (no badge element when count is 0) prevents hydration mismatches
- **`deleteImageFile` runs on clear/delete immediately** — not batched into Save — matching existing pattern for instant feedback
- **Consistent server action return types**: All hero carousel actions now return structured `{ success, item/message }` — no throw for validation failures

### In Progress
- (no items in progress — all product infrastructure + security hardening + code review fixes complete)

### Blocked
- (none)

## Security & Data-Integrity Hardening — Complete ✅

### What was fixed (22+ issues)

**Cart ownership & security:**
- `actions/cart.ts` — `updateDbCartQuantity`, `removeFromDbCart`, `addToDbCart` all verify cart ownership via `cart.userId` join before mutation; `addToDbCart` uses variant-aware matching (`isNull` for null variantId) to prevent duplicate cart items
- `actions/cart.ts` — Added `enrichGuestCartItems` server action for guest cart display (reads product/variant metadata securely on server)
- `components/root/cart-drawer.tsx` — Increment button disabled when `stockQuantity === 0`
- `components/root/product-detail-client.tsx` — Uses cart context instead of localStorage directly

**File cleanup ordering:**
- `actions/category.ts` — `updateCategory` reads old image before DB write, deletes after success
- `actions/hero-carousel.ts` — `updateHeroCarouselSlide` reads before, deletes after; `deleteHeroCarouselSlide` uses `deleteImageIfUnused` to check remaining references before deleting files
- `lib/upload.ts` — `deleteImageFile` resolves `..` then checks against `public/upload/` boundary (path traversal protection)

**Order security:**
- `actions/orders.ts` — `placeOrder` now has Zod schema validation, stock pre-check for every item, atomic stock decrement inside `db.transaction()`, error logging to console before returning failure
- `app/(root)/orders/[id]/confirmation/page.tsx` — Verifies user ownership via session + `order.userId` before showing order details
- `components/root/checkout-form.tsx` — Catches `placeOrder` errors in `startTransition`

**Listing & navigation:**
- `app/(root)/categories/[slug]/page.tsx` — Filters to active-only categories
- `app/(root)/shop/page.tsx` — Sort union includes `"name-desc"`
- `app/(root)/products/[slug]/page.tsx` — Breadcrumb uses actual `product.name` inside Suspense
- `components/root/product-listing.tsx` — Filter count badge correct precedence; removed redundant `window.location.href` (dual navigation with `router.push`)

**Admin editor fixes:**
- `components/admin/hero-section/hero-slide-editor.tsx` — Form resets on slide change via `useEffect`; calls `onSave` on submit
- `components/admin/products/product-editor-panel.tsx` — `productLoaded` guard disables save until category fetch completes

**Schema integrity:**
- `db/schema/cart-order-schema.ts` — `cart_item` has `uniqueIndex` on `(cartId, productId, variantId)`; `orderItem.productId` FK changed to `onDelete: "restrict"`
- `db/schema/product-schema.ts` — `productImage` composite FK `(variantId, productId)` → `productVariant(id, productId)` with `onDelete("cascade")`; `productVariant` has `uniqueIndex` on `(id, productId)`

**Display fixes:**
- `components/root/product-image-gallery.tsx` — Thumbnail `alt` falls back to `productName`
- `components/root/product-card.tsx` — Discount percentage badge displays dynamic `-{percent}%`

### Migration applied
- `drizzle/0007_powerful_changeling.sql` — Behind (initial FK + unique index changes, superseded by 0008)
- `drizzle/0008_light_sheva_callister.sql` — **Applied to DB**: corrected composite FK on `productImage(variantId, productId)` → `productVariant(id, productId)` with `ON DELETE CASCADE`; added `uniqueIndex("productVariant_id_productId_idx")` on `productVariant(id, productId)`

### Verification
- `npm run lint` passes with 0 errors (14 pre-existing warnings)

## Code Review Fixes — Complete ✅

### What was fixed (6 issues)

1. **Carousel initial scroll state** (`components/ui/carousel.tsx`) — Added `onSelect(api)` call in `requestAnimationFrame` after effect mount to seed `canScrollPrev`/`canScrollNext` state; arrow buttons were disabled on mount until first interaction
2. **Invalid Tailwind token** (`components/root/layout/header.tsx:87`) — Fixed `after:bg-primary-background` → `after:bg-primary-foreground` (invalid token was silently breaking the active nav indicator)
3. **Unrequested emoji** (`components/root/cart-drawer.tsx:102`) — Replaced `🐾` emoji with lucide `ImageIcon` for consistency with product image gallery empty state pattern
4. **Duplicate `buildNavItems`** — Extracted to `lib/navigation-data.ts`; both `header.tsx` and `mobile-nav.tsx` now import from the shared module instead of maintaining separate copies
5. **Featured check inconsistency** (`components/root/layout/mobile-nav.tsx:39`) — Featured check now includes `node.image` (matching `header.tsx`: `node.description || node.image`); description fallback also added
6. **Unnecessary comment** (`constants/index.ts:55`) — Removed `//path to upload files` comment (violates "no comments explaining what the code does" rule)

### Verification
- `npm run lint` passes with 0 errors (14 pre-existing warnings)

### Step 19: Reusable Tiptap Rich-Text Editor — Complete ✅
 - **`components/ui/rich-text-editor.tsx`** — New reusable `RichTextEditor` component using Tiptap
   - `StarterKit` + `Link` extensions
   - Controlled value/onChange pattern
   - Toolbar with bold, italic, strikethrough, heading 2/3, bullet/ordered lists, blockquote, code block, link, undo, redo
   - All prose styling via Tailwind arbitrary variants (`[&_h2]:`, `[&_p]:`, etc.) — no `@tailwindcss/typography` plugin
   - `immediatelyRender: false` for SSR safety
   - `onUpdate` normalizes `'<p></p>'` to `""` for nullable DB columns
   - Supports `editable={false}` for read-only display
  - **`validation/product.ts`** — Added `max(50000)` guard to `variantSchema.description`
  - **Lint**: `npm run lint` passes with 0 new errors (14 pre-existing warnings)

### Step 20: Product Content Fields + Storefront Upgrades — Complete ✅

**Schema & migration:**
- `db/schema/product-schema.ts` — Added `description` (text), `features` (text), `moreInformation` (text) to `product` table; removed `description` from `product_variant`
- `drizzle/0009_oval_nebula.sql` — Auto-generated migration; applied to local PostgreSQL

**Validation & server actions:**
- `validation/product.ts` — Added `description`, `features`, `moreInformation` to `productSchema` (all `max(50000)`); removed `description` from `variantSchema`
- `actions/products.ts` — `ProductInput`, `createProduct`, `updateProduct` all handle 3 new fields; `VariantInput`, `createVariant`, `updateVariant` no longer include `description`; `FullProductDetail` updated with top-level content fields

**Query layer:**
- `db/query/products.ts` — `productWithRelations` includes new fields; `ProductDetail` type updated; `getRelatedProducts(productId, categoryId?, brandId?, limit?)` — category-first then brand-fallback then latest products, returns `ProductRow[]`

**Admin editor:**
- `components/admin/products/product-editor-panel.tsx` — New "Product content" section with 3 `RichTextEditor` fields (Description, Key Features, More Information) placed between Category selection and Variants; state and save handler updated; variant `description` field removed from add/edit forms
- `components/admin/products/product-workspace.tsx` — `handleSave` accepts the 3 new content fields

**Storefront product detail page:**
- `components/root/product-detail-client.tsx` — Removed variant description accordion; added 3 product-level accordions (Description, Key Features, More Information) using `Accordion type="multiple"` with the same prose styles as the editor; Description opens by default when present; rendered inside the right column under the buy box
- `components/root/product-page-client.tsx` — Accepts and passes `description`, `features`, `moreInformation` props
- `app/(root)/products/[slug]/page.tsx` — Passes product content fields; fetches related products via `getRelatedProducts`; renders full-width sections below the grid

**Related Products:**
- `components/root/related-products.tsx` (new) — Server component rendering `ProductCard[]` in a `grid-cols-2 md:grid-cols-4` layout with "You may also like" heading; returns `null` when empty

**Dummy Reviews:**
- `components/root/product-reviews.tsx` (new) — 3 hardcoded reviews with author, rating (StarIcon), date, title, body; average rating badge; no DB tables

**Replaced prior work:**
- Step 19's variant-description `RichTextEditor` wiring in the admin editor panel was removed — description fields now sit on the product, not the variant. The variant `description` column was dropped from the DB.

**Verification:**
- `tsc --noEmit` — 0 errors
- `npm run lint` — 0 errors (14 pre-existing warnings)

### Step 21: Wishlist Feature — Complete ✅

**Schema & migration:**
- `db/schema/wishlist-schema.ts` — New `wishlist_item` table (id, userId, productId, createdAt) with FK to user (cascade) and product (cascade), unique index on (userId, productId), indexes on userId and productId
- `drizzle/0010_sweet_dracula.sql` — Auto-generated migration; applied via psql
- `db/schema/index.ts` — Added re-export

**Guest layer:**
- `lib/wishlist.ts` — `getGuestWishlist()`, `setGuestWishlist()`, `toggleGuestWishlist()`, `isInGuestWishlist()` using `localStorage("wishlist")`; dispatches `wishlist-updated` on changes

**Server actions:**
- `actions/wishlist.ts` — `toggleWishlistItem(productId)` (upsert/delete), `removeFromWishlist(productId)`, `removeFromWishlistById(id)`, `syncGuestWishlistWithDb(guestIds)` (merge on login), `getMyWishlistProductIds()` (returns `string[]`); all use `requireUser()` pattern from cart; `revalidateTag("wishlist-<userId>", "max")`

**Query layer:**
- `db/query/wishlist.ts` — `getWishlistProductIds(userId)` (returns `string[]`), `getWishlistProducts(userId)` (returns `WishlistItemWithProduct[]` with full `ProductRow` data); uses same `minPriceExpr`/`minSalePriceExpr` subqueries as `products.ts`; joins on brand + primaryImage; cached with `cacheTag` + `cacheLife`

**Client context:**
- `components/root/wishlist-context.tsx` — `WishlistProvider` wrapping children with `useSession`; mirrors `CartProvider` pattern: guest mode via localStorage, logged-in mode via DB, guest→DB sync on login; exposes `wishlistProductIds`, `isLoading`, `isInWishlist()`, `toggleWishlist()`; optimistic toggle with rollback on error
- `app/(root)/layout.tsx` — Wrapped `<WishlistProvider>` inside `<CartProvider>`

**Toggle button:**
- `components/root/wishlist-toggle-button.tsx` — Dual-mode client component: `variant="overlay"` (absolute-positioned rounded-full heart for ProductCard image) and `variant="inline"` (outline icon-button for product detail); filled red when in wishlist, outline when not; calls `toggleWishlist` from context

**Header:**
- `constants/index.ts` — Replaced `Contact Us` / `HeadphonesIcon` entry with `Wishlist` / `HeartIcon` → `/user/wishlist`

**ProductCard:**
- `components/root/product-card.tsx` — Added `<WishlistToggleButton>` in top-right corner of image container (positioned opposite the sale badge); uses `e.preventDefault()` + `e.stopPropagation()` inside overlay to prevent Link navigation

**Product detail page:**
- `components/root/product-detail-client.tsx` — Added `<WishlistToggleButton variant="inline">` after Add to Cart button

**Wishlist page:**
- `app/user/wishlist/page.tsx` (new) — Auth-guarded server component; fetches wishlist via `getWishlistProducts`; renders `grid-cols-2 sm:grid-cols-3 lg:grid-cols-4` of `ProductCard`s with count badge; empty state with `HeartIcon` placeholder + "Browse products" link

**Verification:**
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 errors (pre-existing warnings only)
- `npm run build` — Compiles successfully

## `createCategory showOnHome` Fix — Complete ✅ (2026-07-04)

### Bug
`createCategory` in `actions/category.ts` accepted `showOnHome` in its input type but never passed it to the INSERT statement. Passing `showOnHome: true` during category creation was silently ignored; the column defaulted to `false` in the DB.

### Fix
Added `showOnHome: input.showOnHome ?? false` to the INSERT values at `actions/category.ts:77`.

### Verification
- `npx tsc --noEmit` — 0 errors

## Seed Real Product Data — Complete ✅ (2026-07-05)

### What was built
- **`public/placeholder/`** — 8 category-specific SVG placeholders (dog-food, dog-treat, dog-chew-toy, dog-plush, dog-ball, cat-food, cat-treat, cat-toy, default) with color-coded gradient backgrounds and simple product silhouettes
- **`db/seed/product-seed.ts`** — Idempotent Drizzle seed script inserting 6 brands, 20 products, ~50 variants, and images + category assignments
- **`package.json`** — Added `db:seed:products` script

### Data seeded
**Brands (6):** Pedigree, Royal Canin, Whiskas, Hill's Science Diet, Blue Buffalo, Acme Pets

**Products by category:**
| Category | Products |
|----------|----------|
| Dogs → Dry Food | Pedigree Adult Dry, Royal Canin Medium Adult, Hill's Adult |
| Dogs → Wet Food | Pedigree Wet Pouches (Chicken/Beef/Lamb) |
| Dogs → Puppy Food | Royal Canin Puppy Dry |
| Dogs → Biscuit Treats | Pedigree Biscrok (250g/500g/1kg) |
| Dogs → Dental Treats | Royal Canin Dental Chews (S/M/L) |
| Dogs → Meaty Treats | Pedigree Meaty Treats (150g/300g) |
| Dogs → Chew Toys | Acme Tough Chew Bone, Kong Classic (S/M/L) |
| Dogs → Plush Toys | Acme Plush Squeaky Toy (S/L) |
| Dogs → Interactive | Acme Puzzle Feeder (Standard/Advanced) |
| Dogs → Fetch | Acme Tennis Balls (3-pack/6-pack) |
| Cats → Dry Food | Whiskas Adult, Royal Canin Indoor (3 sizes) |
| Cats → Wet Food | Whiskas Wet Pouches (Fish/Chicken/Beef) |
| Cats → Kitten Food | Whiskas Kitten Dry (1kg/3kg) |
| Cats → Treats | Whiskas Temptations (60g/120g) |
| Cats → Toys | Acme Catnip Mouse (Single/3-pack), Acme Feather Wand (Standard/Deluxe) |

### Key features
- ~30% of variants have `salePrice < price` for discount badge demo
- Realistic Tiptap HTML for description/features/moreInformation accordions
- Variant attributes (e.g., `{"Breed Size": "Small"}`) on product_variant
- Placeholder SVGs with color-coded gradients matching category types
- Idempotent — checks slug before inserting

### Verification
- `npx tsc --noEmit` — 0 errors
- Shop page renders all 20 products with pagination (2 pages)
- Category page filters correctly (3 products in Dogs Dry Food)
- Product detail page shows variant selector, sale strikethrough, rich content accordions, related products, reviews
- Home page shows categories and brands

## Email Verification (OTP via Nodemailer) — Complete ✅ (2026-07-06)

### What was built
- **`lib/email.ts`** — Nodemailer transporter with lazy `getTransporter()` from env vars, exported async `sendEmail({ to, subject, text })`
- **`lib/auth.ts`** — Added `emailOTP` plugin with `overrideDefaultEmailVerification: true`, `sendVerificationOnSignUp: true`, `expiresIn: 300`, and `sendVerificationOTP` callback that sends branded emails via Nodemailer for all OTP types (email-verification, sign-in, forget-password, change-email)
- **`lib/auth-client.ts`** — Added `emailOTPClient()` plugin
- **`app/(auth)/verify-email/page.tsx`** — Code input page with branded split layout matching login/signup: 6 individual digit boxes, auto-focus, paste support, auto-submit on 6th digit, resend with 30s cooldown, success animation, fallback card for missing email param; wrapped in `Suspense` for `useSearchParams()`
- **`app/(auth)/signup/page.tsx`** — After `signUp.email()` success, redirects to `/verify-email?email=...` instead of dashboard; removed unused `data`/`role` variables and invalid `body` access on error type
- **`.env`** — Added `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`

### Dependencies installed
- `nodemailer` (runtime)
- `@types/nodemailer` (dev)

### Flow
1. User signs up → Better Auth auto-sends 6-digit OTP via Nodemailer (`sendVerificationOnSignUp: true`)
2. User redirected to `/verify-email?email=...`
3. User enters code from email → `authClient.emailOtp.verifyEmail()` validates via Better Auth
4. On success → redirected to `/user/dashboard`

### Design decisions
- Used Better Auth's built-in `emailOTP` plugin instead of custom flow — no custom tables, endpoints, or server actions needed
- Standard 6-digit code with 300s (5 min) expiry — Better Auth defaults
- `resendStrategy` defaults to `"rotate"` (generates new code on each resend)
- `allowedAttempts` defaults to 3 (auto-invalidates code after 3 wrong attempts)
- Code inputs: 6 individual boxes with auto-focus progression, Backspace navigation, paste handling
- No auto-submit via `useEffect` — uses direct `setTimeout` after 6th digit input to verify immediately
- Missing email → fallback card with sign-up link (no redirect to login if user navigates directly)

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 errors (pre-existing warnings only)
- Next.js dev server: 0 config errors, 0 session errors

## Auth Route Redirect — Complete ✅ (2026-07-07)

### What was fixed
- **`proxy.ts`** — Added redirect logic for authenticated users visiting `/login`, `/signup`, or `/verify-email`:
  - Admins get redirected to `/admin/dashboard`
  - Users get redirected to `/user/dashboard`
  - Unauthenticated users visiting protected routes continue to be redirected to `/login`
- **`proxy.ts` matcher** — Added `/login`, `/signup`, `/verify-email` to the middleware matcher array

### Verification
- `npx tsc --noEmit` — 0 errors

## Hybrid Rendering Fix — Complete ✅ (2026-07-07)

### What was fixed
- **`components/root/product-listing.tsx`** — Fixed stale-state bug where `useState(initialProducts)` prevented product grid from updating after `router.push()` navigation (pagination, filter changes). Products, total, and totalPages now read from props directly. Page is derived from `searchParams` (URL is source of truth). Added `key` prop to force clean remount on filter/navigation changes.

### What was added
- **`app/(root)/shop/page.tsx`** — Added `metadata` export with title "Shop Pet Products — WhiskerCare Hub" and description for SEO
- **`app/(root)/categories/[slug]/page.tsx`** — Added `generateMetadata` function for dynamic category-specific SEO titles and descriptions

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors, 0 new warnings (1 pre-existing error, 19 pre-existing warnings)

## Search Functionality — Complete ✅ (2026-07-07)

### What was built
- **`app/(root)/search/page.tsx`** — New search results page at `/search?q=...` with `generateMetadata` for SEO (dynamic title/description based on search term). Server component with Suspense skeleton fallback. Uses `getFilteredProducts({ search })` for RSC-powered initial fetch. Passes a `key` prop for clean remount on navigation.

- **`components/root/search-results.tsx`** — New lean client component: product grid (`ProductCard`), sort dropdown, pagination, result count, and empty state ("No results found" / "Enter a search term"). No brand/tag/price filters (irrelevant on search).

- **`components/root/search-bar.tsx`** — Wired navigation into the header SearchBar. All `onSelect` handlers (recent, trending, filtered suggestions) and Enter key now navigate to `/search?q=...`. Added `useRouter` and `navigateToSearch` helper.

### Performance optimization
- **`drizzle/0011_search_trgm.sql`** — Migration enabling `pg_trgm` extension and creating a GIN index (`product_name_trgm_idx`) on `product.name` using `gin_trgm_ops`. This converts `ILIKE '%term%'` from sequential scan → index scan, critical for search performance at scale. Apply with `npm run db:migrate`.

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors, 0 new warnings

## Search Bar UX Fixes — Complete ✅ (2026-07-08)

### What was fixed
1. **Click-outside close dropdown** (`components/root/search-bar.tsx:67-75`) — Added `mousedown` listener on `document`; closes suggestion dropdown when clicking outside the search container ref.

2. **Lazy suggestions fetch** (`components/root/search-bar.tsx:77-93`) — Removed mount `useEffect` fetching suggestions on page load. Suggestions now fetch only on `onFocus`, with a `loaded` guard ensuring a single network call. Eliminates unnecessary API call on every page render.

3. **Search text persistence** (`components/root/search-bar.tsx:58-63`) — Removed `setValue("")` from `navigateToSearch`. Search text now stays visible in the input after navigating to `/search?q=...`.

4. **X clear button fix** — Restored broken `setValue("")` + indentation in the clear button `onClick` (corrupted by earlier edit that hit wrong occurrence).

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors (1 pre-existing error, 19 pre-existing warnings)

## Hot Picks of the Week — Complete ✅ (2026-07-09)

### What was built
- **`db/schema/hot-pick-schema.ts`** — `hot_pick` table (id, productId FK cascade, position, isActive, label, note, timestamps) with unique index on productId and index on position
- **`db/query/hot-picks.ts`** — `getHotPicksPublic()` (active picks, cached, returns `{ title, products: ProductRow[] }`) and `getHotPicksManager()` (all picks for admin)
- **`actions/hot-picks.ts`** — Server actions: `addHotPick`, `removeHotPick`, `reorderHotPicks`, `updateHotPick` (isActive, label); all use `requireAdmin()`, zod validation, `revalidatePath("/admin/hot-picks")` + `revalidatePath("/")`
- **`validation/hot-pick.ts`** — Zod schemas: `hotPickSchema`, `hotPickUpdateSchema`, `hotPickReorderSchema`
- **`app/admin/hot-picks/page.tsx`** — Admin page fetching manager data + all products for picker, passing both to workspace
- **`components/admin/hot-picks/hot-picks-workspace.tsx`** — Admin workspace: table of picks with up/down reorder, remove, active toggle, label input with save button, "Add product" button
- **`components/admin/hot-picks/add-hot-pick-dialog.tsx`** — Searchable product picker dialog with already-added disable
- **`components/root/hot-picks-section.tsx`** — Public horizontal scroll/snap rail of `ProductCard` components with section title and "View all" link
- **`app/(root)/page.tsx`** — Integrates `getHotPicksPublic()` into `Promise.all`, renders `<HotPicksSection>` after BrandSection
- **`constants/index.ts`** — Added "Hot Picks" nav item under "Home page" → `/admin/hot-picks`
- **`db/query/products.ts`** — Exported `minPriceExpr`, `minSalePriceExpr`, `avgRatingExpr`, `reviewCountExpr`, `productWithRelations` for reuse
- **`drizzle/0013_large_nova.sql`** — Migration (generated, apply with `npm run db:migrate`)

### Key design decisions
- **Dedicated `hot_pick` table** (not columns on product) — clean add/remove/reorder, mirrors hero-carousel pattern
- **Single curated list** with admin-editable label (defaults "Hot Picks of the Week")
- **Horizontal scroll rail** — use-existing-ProductCard, snap-mandatory, scrollbar-thin
- **No image upload** — uses product's own primary image via existing ProductCard
- **Unique index on productId** — prevents adding the same product twice
- **`cacheTag("products")`** for `getHotPicksPublic()` — automatically invalidated by admin actions

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 errors (pre-existing `<img>` warnings only)

## Auto Best-Sellers + Paginated Hot Picks — Complete ✅ (2026-07-09)

### What was built
- **`db/query/hot-picks.ts`** — Added `getWeeklyTopSellingProductIds()` (confirmed orders, last 7 days, by quantity), `getHotPicksCombinedList()` (cached, merges manual active picks + top 8 sellers deduped), paginated `getHotPicksPublic(page, pageSize)` returning `{ title, products, total, hasMore }`, and `getHotPicksManager()` returning `{ manual, auto }` with weekly sold counts
- **`actions/hot-picks.ts`** — Added `getHotPicksPage` public server action (no auth), calls cached combined list, returns next page slice
- **`components/root/hot-picks-section.tsx`** — Converted to client component with `items`/`page`/`loadingMore`/`hasMore` state; "View more" button fetches next 10 via server action with spinner (`Loader2Icon`); hidden when exhausted; "View all → /shop" link retained
- **`app/(root)/page.tsx`** — Calls `getHotPicksPublic(1, 10)`, passes `hasMore` to section
- **`app/admin/hot-picks/page.tsx`** — Passes `{ manual, auto }` from updated `getHotPicksManager`
- **`components/admin/hot-picks/hot-picks-workspace.tsx`** — Added read-only "Best sellers this week" section below curated table: `Auto` badge (`variant="outline" border-primary/30 text-primary`), "Sold N this week" sales column

### Key design decisions
- **Combined list cached**, pagination is a slice — "View more" uses same cached data as initial render
- **Auto products positioned at 1000+** to always sort after manual picks
- **Dedup by product ID** — manually picked products never appear in auto section
- **No migration needed** — all data derived from existing `order`/`orderItem` tables
- **Admin auto section is read-only** — shows which products auto-populate and their weekly sales, no dismiss

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new warnings (20 pre-existing)

## Context Files — Complete ✅ (2026-07-10)

### What was created
- **`context/ui-tokens.md`** — Complete design token documentation from `app/globals.css`: all OKLCH color values (light + dark), font tokens, radius tokens, sidebar tokens, plus critical rules for token usage
- **`context/library-docs.md`** — Third-party library patterns: Better Auth config, Drizzle ORM caching, shadcn/ui style conventions, react-hook-form + Zod form pattern, icon usage, toast patterns, cmdk search, embla carousel, Tiptap rich text, motion animations, Nodemailer email, image upload, localStorage state, package.json quick reference
- **`context/build-plan.md`** — Priority-ordered roadmap: P0 services booking, P1 admin dashboard, P2 user dashboard, P3 check-email bug fix, P4 NavUser, P5 footer, P6 forgot password, P7 account pages, deferred/blocked items, technical debt

### Verification
- All 3 files written to `context/`
- All 9 context files now present (project-overview, architecture, ui-tokens, ui-rules, ui-registry, code-standards, library-docs, build-plan, progress-tracker)

## Landing Sections — Complete ✅ (2026-07-10)

### What was built
- **`db/schema/landing-section-schema.ts`** — 3 tables: `landing_section` (title, subtitle, slug, type, position, isActive, productLimit, timestamps), `landing_section_product` (junction with position, unique on sectionId+productId), `landing_section_rule` (categoryId, minDiscountPercent, sortBy). Relations wired for all FK joins.
- **`db/schema/index.ts`** — Added re-export
- **`db/query/landing-sections.ts`** — `getLandingSections()` (admin list with product count + rule metadata), `getLandingSectionById(id)` (full section with products + rule), `getActiveLandingSections()` (public, handles manual + rule types, populates `ProductRow[]` for each section)
- **`db/query/products.ts`** — Added `discountPercentExpr` (max discount across active variants) and `getProductsByIds(ids)` (returns products in ID order)
- **`db/query/hot-picks.ts`** — Made `getWeeklyTopSellingProductIds()` exported for reuse by rule sections
- **`validation/landing-section.ts`** — Zod schemas: `landingSectionSchema` (title, subtitle, slug, type, isActive, productLimit, productIds, categoryId, minDiscountPercent, sortBy), `landingSectionUpdateSchema` (partial), `landingSectionReorderSchema`
- **`validation/index.ts`** — Added re-exports + type export
- **`actions/landing-sections.ts`** — Server actions: `createLandingSection`, `updateLandingSection`, `deleteLandingSection`, `reorderLandingSections`; all use `requireAdmin()`, Zod validation, `revalidateTag("landing-sections", "max")` + `revalidatePath("/")`
- **`app/admin/landing-sections/page.tsx`** — Admin list page with Suspense
- **`app/admin/landing-sections/new/page.tsx`** — Admin create page with category options + product picker
- **`app/admin/landing-sections/[id]/edit/page.tsx`** — Admin edit page, pre-populates form from DB
- **`components/admin/landing-sections/landing-sections-workspace.tsx`** — Admin workspace: table of sections with up/down reorder, type badge, status toggle, edit link, delete
- **`components/admin/landing-sections/landing-section-form.tsx`** — Shared form: title/subtitle/slug/active/limit fields, type toggle (manual ↔ rule), manual mode has reorderable product list + single-select ProductPickerDialog, rule mode has category select + min discount + sort by
- **`components/admin/product-picker-dialog.tsx`** (new, shared) — Extracted from `AddHotPickDialog`: reusable searchable product picker with configurable title/description/debounce
- **`components/admin/hot-picks/add-hot-pick-dialog.tsx`** — Refactored to thin wrapper around shared `ProductPickerDialog`
- **`components/root/landing-section-rows.tsx`** — Public server component rendering sections as titled product grids using `ProductCard`
- **`app/(root)/page.tsx`** — Integrates `getActiveLandingSections()` into `Promise.all`, renders `<LandingSectionRows>` after Hot Picks
- **`constants/index.ts`** — Added "Landing Sections" nav item under "Home page" → `/admin/landing-sections`

### Key design decisions
- **Manual + Rule types** — Admin chooses per section: manual (curated product list with reorder) or rule-based (auto-populated by category, discount threshold, and sort order)
- **Coexists with Hot Picks** — Sections render after Hot Picks on the home page via separate `<LandingSectionRows>` component
- **Discount computed from variants** — `discountPercentExpr` uses MAX of `ROUND((1 - salePrice/price) * 100)` across active variants — no stored `discountPercent` column
- **Shared `ProductPickerDialog`** — Extracted from `AddHotPickDialog` with configurable title/description; both features use it
- **Dedicated `cacheTag("landing-sections")`** — All mutations call `revalidateTag("landing-sections", "max")` + `revalidatePath("/")`
- **Rule sections skip empty** — If a rule-based section has 0 matching products, it is omitted from the public render (no empty section shows up)
- **Plain text + TS union for enums** — `type`, `sortBy` columns use `text(...)` + `$type<>`, not `pgEnum` — matches existing project convention

### Migration
- `drizzle/0014_reflective_kinsey_walden.sql` — Generated and applied

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors, 0 new warnings

## Recently Viewed Section — Complete ✅ (2026-07-11)

### What was built
- **`db/schema/recently-viewed-schema.ts`** (new) — `recently_viewed` table: `id` (text PK), `userId` (text FK → user.id, cascade), `productId` (text FK → product.id, cascade), `viewedAt` (timestamp, default now). Unique constraint on `(userId, productId)`. Composite index on `(userId, viewedAt)`. Relations wired for `product` one-relation.
- **`db/schema/index.ts`** — Added re-export
- **`drizzle/0017_purple_valkyrie.sql`** — Migration generated via `drizzle-kit generate` and applied via `drizzle-kit migrate`
- **`db/query/recently-viewed.ts`** (new) — `getRecentlyViewed(userId, limit=10)`: fetches productIds ordered by viewedAt desc (limit 10), then maps to `ProductRow[]` via `getProductsByIds()`. No caching applied (per-user data). Returns empty array when no rows.
- **`actions/recently-viewed.ts`** (new) — `recordRecentView(productId)` server action: session-gated (guests no-op), upsert via `onConflictDoUpdate` on `[userId, productId]` columns (updates viewedAt). Catches FK violations (deleted product) silently.
- **`components/root/record-recently-viewed.tsx`** (new, `"use client"`) — Thin wrapper: `useEffect` fires `recordRecentView(productId)` on mount. Non-blocking to SSR. Returns null.
- **`app/(root)/products/[slug]/page.tsx`** — Renders `<RecordRecentlyViewed productId={product.id} />` before `<ProductPageClient>` (fires on every product view, action self-guards for guests).
- **`app/(root)/page.tsx`** — After `Promise.all`, reads session via `auth.api.getSession({ headers: await headers() })`. If session exists, calls `getRecentlyViewed(session.user.id)`. Renders "Recently Viewed" section with `<LandingSectionCarousel columns={5}>` after HeroCarousel and before Hot Picks. Section + heading omitted when no session or empty result.

### Key design decisions
- **text PK columns** — `id`, `userId`, `productId` all use `text` to match Better Auth's `user.id` type and the repo-wide convention (every existing table uses `text("id").primaryKey()`)
- **Reuses `getProductsByIds`** instead of Drizzle `with: { product: true }` — the raw product relation lacks computed fields (`minPrice`, `primaryImage`, `brandName`, etc.) that `ProductCard`/`LandingSectionCarousel` require. `getProductsByIds` also preserves input order (via Map + ids.map) and auto-filters deleted products.
- **No revalidation** — `getRecentlyViewed` is uncached (no `"use cache"`); record action doesn't call `revalidatePath("/")`
- **Placement: after hero, before Hot Picks** — user-specific content near the top, not competing with admin-curated sections
- **No schema default on `id`** — matches all 20 existing tables in the repo; `randomUUID()` supplied in the action
- **`onConflictDoUpdate` target uses column array** `[recentlyViewed.userId, recentlyViewed.productId]` — not the constraint object (Drizzle's `target` type is `IndexColumn | IndexColumn[]` where `IndexColumn = PgColumn`)

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 1 pre-existing error + 24 warnings (identical baseline; no new issues)
- Migration applied successfully via `drizzle-kit migrate`

## Admin Pagination — Complete ✅ (2026-07-11)

### What was built
- **`db/query/products.ts`** — Added `getProductsManager({ page, pageSize })` returning `{ products, total, totalPages, page, pageSize }`. Same query as `getProducts()` but with `limit`/`offset` and a `count(*)` aggregate. No caching (admin-only).
- **`db/query/brands.ts`** — Added `getBrandsManager({ page, pageSize })` returning `{ brands, total, totalPages, page, pageSize }`. Ordered `asc(brand.name)`. No caching.
- **`db/query/category.ts`** — Added `getCategoryTreeManager({ page, pageSize })` returning `{ tree, totalPages, page, totalActive, totalAll }`. Builds full tree in memory, counts active/total from all nodes, then slices roots by page. Sub-trees travel with their root. No caching.
- **`app/admin/products/page.tsx`** — Converted to `searchParams: Promise<{ page?: string }>` + `<Suspense>`. Calls `getProductsManager({ page })`. Passes `page`, `totalPages`, `total` to workspace.
- **`app/admin/brands/page.tsx`** — Converted to searchParams + Suspense. Calls `getBrandsManager`. Passes pagination props.
- **`app/admin/categories/page.tsx`** — Converted to searchParams + Suspense. Calls `getCategoryTreeManager`. Passes `tree`, `page`, `totalPages`, `totalActive`, `totalAll`.
- **`components/admin/products/product-workspace.tsx`** — Added `page`, `totalPages`, `total` props. Renders `<Pagination>` below `<ProductList>` in a wrapper `div`. Navigation via `router.push("/admin/products?page=N")`.
- **`components/admin/products/product-list.tsx`** — Added `total` prop. Header shows `{total} total` instead of `{products.length} total`.
- **`components/admin/brands/brand-workspace.tsx`** — Added `page`, `totalPages`, `total` props. Brand list Card wrapped in `div` with `<Pagination>` below. Header shows `{total} total`. Navigation via `router.push("/admin/brands?page=N")`.
- **`components/admin/category/category-workspace.tsx`** — Added `page`, `totalPages`, `totalActive`, `totalAll` props. Tree Card wrapped in `div` with `<Pagination>` below. Summary stats use server-computed `totalActive`/`totalAll` instead of client-side `countActive(tree)`/`totalCategories(tree)`. Removed unused `countActive`/`totalCategories` helper functions. Navigation via `router.push("/admin/categories?page=N")`.

### Design decisions
- **Page size = 10** — Matches Hot Picks admin pagination convention
- **Categories paginate root levels** — Tree structure preserved; each page shows up to 10 root categories with their full sub-trees; `totalActive`/`totalAll` are catalog-wide aggregates computed from the full tree before slicing
- **No caching on admin queries** — All three `*Manager` queries are uncached (`"use cache"` removed) — admin data should always be fresh
- **URL-driven pagination** — `?page=N` in searchParams, consistent with Hot Picks pattern; `<Suspense>` wrapping inner content for loading state

### Files changed
| File | Change |
|------|--------|
| `db/query/products.ts` | Added `getProductsManager` with count + limit/offset |
| `db/query/brands.ts` | Added `getBrandsManager` with count + limit/offset; added `sql` import |
| `db/query/category.ts` | Added `getCategoryTreeManager` with tree build + root slicing + aggregates |
| `app/admin/products/page.tsx` | Converted to searchParams + Suspense; calls `getProductsManager` |
| `app/admin/brands/page.tsx` | Converted to searchParams + Suspense; calls `getBrandsManager` |
| `app/admin/categories/page.tsx` | Converted to searchParams + Suspense; calls `getCategoryTreeManager` |
| `components/admin/products/product-workspace.tsx` | Added pagination props + `<Pagination>` rendering |
| `components/admin/products/product-list.tsx` | Added `total` prop; updated header count |
| `components/admin/brands/brand-workspace.tsx` | Added pagination props + `<Pagination>` rendering; wrapped list in div |
| `components/admin/category/category-workspace.tsx` | Added pagination props + `<Pagination>`; replaced client-side counts with server aggregates |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 26 problems (1 pre-existing error in `product-picker-dialog.tsx`, 25 pre-existing warnings)

## Admin Products Server-Side Filters — Complete ✅ (2026-07-11)

### What was built
- **`db/query/products.ts`** — `AdminProductFilterParams` type added (search, categoryId, brandId, status, stockStatus, minPrice, maxPrice). `getProductsManager` extended to accept filters; builds dynamic `where` conditions for each active filter. Category filter uses BFS descendant resolution via `getCategoryIdDescendantIds(id)`. `getCategoryIdDescendantIds(id)` helper: iterates `getAllCategoriesFlat()`, BFS from the target ID collecting all descendant IDs.
- **`app/admin/products/page.tsx`** — Parses `q`, `category`, `brand`, `status`, `stock`, `minPrice`, `maxPrice` from `searchParams`. Passes filter values to both `getProductsManager` and `<ProductWorkspace>`.
- **`components/admin/products/product-workspace.tsx`** — Filter card UI above the split grid: name `<Input>` (debounced 300ms), category/brand/status/stock `<Select>` dropdowns, min/max price `<Input>` (apply on blur + Enter), "Clear all" button. `buildQuery()` constructs URL with all active filters + preserves current page. `goToPage()` calls `buildQuery`. Controlled inputs synced from server props (no useEffect sync — local state stays consistent via URL-driven flow).
- **`components/admin/products/product-list.tsx`** — Removed client-side search state and filtering logic (name search now server-side). Simplified empty state: distinguishes "no products at all" from "no products matching filters" via `total` prop.

### Filter parameters
| Param | Source | Behavior |
|-------|--------|----------|
| `q` | Text input (debounced 300ms) | `ILIKE` match on product name |
| `category` | Select dropdown | Resolves category ID + all descendants (BFS) |
| `brand` | Select dropdown | Direct `eq(brandId)` |
| `status` | Select dropdown | "active" → `isActive=true`, "inactive" → `isActive=false`, "all" → no filter |
| `stock` | Select dropdown | "in-stock" → `stockQuantity > 0`, "out-of-stock" → `stockQuantity = 0`, "all" → no filter |
| `minPrice` / `maxPrice` | Number inputs (blur/Enter) | Applied against min variant price subquery |

### Files changed
| File | Change |
|------|--------|
| `db/query/products.ts` | Added `AdminProductFilterParams`, `getCategoryIdDescendantIds`, extended `getProductsManager` with filters |
| `app/admin/products/page.tsx` | Parses 7 filter searchParams, passes to query + workspace |
| `components/admin/products/product-workspace.tsx` | Filter card UI, buildQuery, debounced search, controlled inputs |
| `components/admin/products/product-list.tsx` | Removed client-side search/filtering, kept total prop |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 26 problems (1 pre-existing error in `product-picker-dialog.tsx`, 25 pre-existing warnings); no new issues from filter code

## Services Booking — Stage 1: Schema, Admin UI, CRUD — Complete ✅ (2026-07-12)

### What was built
- **`db/schema/services-schema.ts`** — `service`, `provider`, `providerService` (junction), `availabilityTemplate` tables. All use `text("id").primaryKey()` + `randomUUID()`, `numeric(10,2)` pricing, plain `text` enums via `$type<>`, naive `timestamp()` (no `withTimezone`), FK `onDelete: "cascade"`, indexes.
- **`drizzle/0019_services_booking.sql`** — Generated + applied migration.
- **`validation/services.ts`** — Zod schemas: `serviceSchema`/`serviceUpdateSchema`, `providerSchema`/`providerUpdateSchema`, `availabilityTemplateSchema`/`availabilityTemplateUpdateSchema` (standalone `.superRefine`, since `.partial()` can't be used on refined schemas), `parseTimeToMinutes` helper.
- **`db/query/services.ts`** — `getServices`, `getServiceById`, `getProviders`, `getProviderById`, `getAvailabilityTemplates`, `getProviderServiceCount`.
- **`actions/services.ts`** — Admin-guarded CRUD for services, providers, provider↔service assignment, availability templates; `requireAdmin()` inline per file.
- **`app/admin/services/page.tsx` + `services-workspace.tsx` + `service-editor-panel.tsx`** — Split-view workspace with create dialog (react-hook-form + zodResolver), assignment picker.
- **`app/admin/providers/page.tsx` + `providers-workspace.tsx` + `provider-editor-panel.tsx`** — Split-view workspace; provider photo upload via reusable `ImageUploadField` (`uploadImageAction` in `actions/upload.ts`).
- **`constants/index.ts`** — Services + Providers sidebar entries.
- **`components/admin/image-upload-field.tsx`** — Reusable upload field; `HeroImageUploadField` refactored to a thin wrapper.

### Key decisions
- Provider photo URL relaxed to `z.string().min(1)` (allows `/upload/` paths from local storage).
- Create dialogs use `z.input<typeof schema>` for form types when schemas have `.default()`.
- No `/admin/providers/[id]` route — split-view panel architecture (matches categories/brands).

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors (1 pre-existing error in `product-picker-dialog.tsx`)

## Services Booking — Stage 2: Slot Generation + Blackouts — Complete ✅ (2026-07-12)

### What was built
- **`db/schema/services-schema.ts`** — Added `bookingSlot` (id, providerId FK, startsAt/endsAt naive timestamps, isBlocked, isBooked; unique `(providerId, startsAt)` for idempotent generation, indexes) and `providerBlackout` (id, providerId FK, startDate/endDate text `YYYY-MM-DD`, reason; indexes).
- **`drizzle/0020_slots_and_blackouts.sql`** — Generated + applied migration.
- **`lib/services/generate-slots.ts`** — Framework-agnostic core:
  - `generateSlotsForProvider(providerId)` — iterates 30 days ahead, for each day finds active `availabilityTemplate` rows by `dayOfWeek` (0=Sun..6=Sat), slices the window into `slotDurationMinutes` slots using local-time `new Date(y,m,d,h,min)`, skips past slots, `onConflictDoNothing` for idempotency, and marks slots overlapping blackout date ranges as `isBlocked`.
  - `generateSlotsForAllProviders()` — loops all providers with active templates.
  - `applyBlackoutToSlots(...)` — marks unbooked, unblocked slots inside a date range as `isBlocked` (never auto-cancels booked slots).
  - `unblockSlotsForBlackout(...)` — unblocks unbooked slots when a blackout is removed.
- **`db/query/services.ts`** — Added `getOpenSlots(providerId)` (future, unblocked, unbooked, ordered by startsAt) and `getProviderBlackouts(providerId)`.
- **`validation/services.ts`** — Added `blackoutSchema` (YYYY-MM-DD dates, end ≥ start via `superRefine`).
- **`actions/services.ts`** — Added `triggerSlotGeneration(providerId?)` (admin-guarded; single provider or all), `createProviderBlackout` (validates, inserts, then `applyBlackoutToSlots`), `deleteProviderBlackout` (deletes, then `unblockSlotsForBlackout`).
- **`app/admin/providers/page.tsx`** — Precomputes `openSlots` + `blackouts` per provider on page load (matches precompute-now pattern of templates; admin-panel scale).
- **`providers-workspace.tsx`** — "Generate slots" button (all providers) in header.
- **`provider-editor-panel.tsx`** — Per-provider "Generate slots" button; "Open Slots" preview (chips of upcoming slots); "Blackout Periods" section with add-dialog (`type="date"`) + list + delete.

### Key decisions (user-approved)
1. Extend `ProviderEditorPanel` — NO separate `/admin/providers/[id]` route (keep split-view consistency).
2. Server-runtime local timezone for naive timestamps (no explicit tz config); matches existing `publishAt`/`datetime-local` convention. Named tradeoff: revisit if multi-region/UTC-hosted.
3. Precompute open slots + blackouts for all providers on page load (admin-scale; mirrors template precompute).

### Edge cases handled
- Past slots skipped during generation; existing slots skipped (idempotent re-run).
- Blackout on booked slot → left untouched, admin warned via return count.
- Blackout delete unblocks only unbooked slots (no orphaned bookings).
- Day-of-week mismatch between template and generated date handled by `getDay()`.

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors (1 pre-existing error in `product-picker-dialog.tsx`, 28 pre-existing warnings)
- `npm run build` — compiles successfully (all routes, no errors)

## Services Booking — Stage 3: Customer Booking Flow + Payment Seam — Complete ✅ (2026-07-12)

### What was built
- **`db/schema/services-schema.ts`** — Added `booking` (id, slotId FK `restrict`, serviceId FK `restrict`, providerId FK `restrict`, userId FK `set null`, guestName/guestEmail/guestPhone nullable, petName, notes, status `["pending_payment"|"confirmed"|"cancelled"|"completed"]`, transactionRef text; indexes) and `paymentTransaction` (id, gateway, transactionRef, bookingId FK `restrict`, status, amount text, currency, gatewayMetadata). `booking.userId` references `user.id`; uses `text` IDs + `randomUUID()`.
- **`drizzle/0021_booking_and_payment.sql`** — Generated + applied migration (FKs `restrict`/`set null` verified).
- **Payment seam** — `lib/payments/gateway.ts` (`PaymentGateway` interface: `initiatePayment`/`verifyPayment`/`refundPayment`, `InitiatePaymentResult` union with `mode: "redirect" | "client_secret"`), `lib/payments/esewa-gateway.ts` (`EsewaGateway` with documented HMAC-SHA256 signature + credential-less simulated fallback to `/consult-vet/payment/[transactionRef]`), `lib/payments/get-gateway.ts` (`getActivePaymentGateway()` reads `PAYMENT_GATEWAY` env; `"esewa"` default).
- **`validation/services.ts`** — Added `bookingSchema` with `superRefine`: exactly one of `userId` OR (`guestName`+`guestEmail`+`guestPhone`); exported from `validation/index.ts`.
- **`db/query/services.ts`** — Added `getActiveServicesForBooking`, `getProvidersForService`, `expireAbandonedHolds` (lazy 15-min hold expiry — no scheduler exists, so reclaim happens at read time), `getOpenSlotsForBooking` (runs expiry first), `getBookingConfirmation`.
- **`actions/services.ts`** — `deleteService`/`deleteProvider` now block deletion if a referencing `booking` row exists (clear message) — protects real bookings.
- **`actions/bookings.ts`** — `initiateBooking` (resolves ownership server-side; transactional conditional slot claim via `UPDATE … WHERE isBooked=false AND isBlocked=false RETURNING` so two concurrent same-slot bookings can't both succeed; upfront creates `paymentTransaction` + gateway `initiatePayment`, pay_later confirms immediately + sends booking-confirmation email) and `handleEsewaBookingCallback` (success→`confirmed`+email, failure/cancel→release slot + `cancelled`).
- **`app/api/bookings/esewa/callback/route.ts`** — GET handler: decodes `q` → looks up booking by `transactionRef`, calls `handleEsewaBookingCallback`, redirects to confirmation (or `?status=failed`).
- **Customer pages** (all wrapped in `<Suspense>` for PPR; `cacheComponents` is enabled so `force-dynamic` is forbidden):
  - `app/(root)/consult-vet/page.tsx` — service selection grouped by deliveryMode.
  - `app/(root)/consult-vet/book/[serviceId]/page.tsx` — provider picker + day-grouped open-slot list.
  - `app/(root)/consult-vet/book/[serviceId]/[slotId]/page.tsx` — details/confirm form (`components/root/booking-details-form.tsx`), prefills session user, collects guest info when anonymous.
  - `app/(root)/consult-vet/confirmation/[bookingId]/page.tsx` — booking summary; re-entry to payment when `pending_payment`.
  - `app/(root)/consult-vet/payment/[transactionRef]/page.tsx` — simulated payment step (`components/root/simulated-payment-form.tsx`) that calls `handleEsewaBookingCallback` with `SUCCESS`/`CANCELED`.
- **`.env`** — `PAYMENT_GATEWAY=esewa`, empty `ESEWA_MERCHANT_CODE`/`ESEWA_SECRET_KEY` (simulated mode).

### Key decisions (user-approved)
- **Gateway seam for bookings** — build the `PaymentGateway` interface + `EsewaGateway` + `payment_transaction` table now; defer Stripe refactor and order-checkout integration to a later stage.
- **No eSewa/payment existed** — orders were COD-only; payment is net-new. No guest checkout existed either, so a new guest shape was defined reusing `z.string().email()` from `validation/auth.ts`.
- **Lazy hold expiry** (15 min) instead of a cron, because the project has no scheduled jobs; abandoned upfront holds release at the next open-slots read inside a transaction.
- **`booking.transactionRef` is plain text** (no FK) — matches the existing no-`transaction`-table reality.

### Edge cases handled
- Concurrent double-booking → atomic conditional claim fails for the loser (`SLOT_UNAVAILABLE`), rolls back, slot stays free.
- Upfront payment: slot claimed immediately (holds it), released only on cancel/failure/abandonment.
- Abandonment → `expireAbandonedHolds` releases slot + cancels booking at read time.
- Delete service/provider with existing bookings → blocked.
- Guest vs logged-in resolved server-side (never trust client `userId`).

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors (1 pre-existing error in `product-picker-dialog.tsx`, ~33 pre-existing warnings)
- `npm run build` — compiles successfully; consult-vet routes render as Partial Prerender (◐) via Suspense

## Services Booking — Stage 4: Admin Bookings Dashboard — Complete ✅ (2026-07-14)

### What was built
- **`db/schema/services-schema.ts`** — Added `booking.refundStatus` column (`"not_applicable" | "pending_manual" | "processed" | "failed"`); migration `0023_wooden_leper_queen.sql` applied.
- **`db/query/bookings.ts`** — `getBookingsForAdmin({ providerId, status, dateFrom, dateTo, page, pageSize })` returns `{ bookings, total, totalPages, page, pageSize }` with **server-side** SQL `WHERE` filters (provider, status enum, date range) + `desc(booking.createdAt)` sort + `limit/offset`; `getBookingDetail(bookingId)` returns joined `BookingDetailRow`; exported `AdminBookingRow` type.
- **`constants/index.ts`** — `ADMIN_DASHBOARD_DATA.booking` nav group (CalendarCheckIcon + "Bookings").
- **`actions/bookings.ts`** — `requireAdmin()` (inline per file), `cancelBooking` (releases slot via `isBooked=false` + sets status + best-effort `refundPayment` → `pending_manual` on failure, transaction-wrapped), `markBookingCompleted`, `markRefundResolved`, `deleteBooking` (guarded: rejects when `paymentStatus === "success"`; releases slot + cascades `paymentTransaction` delete), `initiateBooking` accepts `paymentModeChoice`.
- **`app/admin/bookings/page.tsx`** — Server Component, `<Suspense>`, parses `provider`/`status`/`date`/`page` searchParams; passes to workspace.
- **`components/admin/bookings/bookings-workspace.tsx`** — Client workspace: provider/status/date filters + "Today" + "Clear", `pending_manual` refund banner, bookings table with icon-button actions (Eye=view, XCircle=cancel, CheckCircle=complete, Trash2=delete — delete disabled when `paymentStatus === "success"`), `ConfirmDeleteDialog` for cancel + delete, detail dialog, `<Pagination>` (filter-preserving `goToPage`, page resets to 1 on filter change), Mark Completed, Mark Refund Resolved.

### Key decisions
- All paid-detection guards use `paymentStatus === "success"` alone (not `paymentMode === "upfront" && paymentStatus`) so the "both" payment mode (below) is handled uniformly.
- Slot release is an inline `update(bookingSlot).set({ isBooked: false })` reused by cancel/delete/callback/expiry.

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run build` — compiles; `/admin/bookings` renders as Partial Prerender (◐)

## Booking "Pay Now" Bug Fix (logged-in users) — Complete ✅ (2026-07-14)

### Bug
Logged-in users could not submit the booking form — the "Pay Now" button did nothing. Root cause: `booking-details-form.tsx` used the full `bookingSchema` (which requires `guestPhone`) for all users; for logged-in users the `phone` input is hidden/empty, so client-side `zodResolver` validation failed silently and blocked submit.

### Fix
- **`validation/services.ts`** — Added `bookingLoggedInSchema` (validates only `petName` + `notes`).
- **`components/root/booking-details-form.tsx`** — Resolver now swaps based on `isGuest`: `bookingLoggedInSchema` for authenticated users, full `bookingSchema` for guests. Server still resolves ownership (never trusts client `userId`).

### Verification
- Browser-tested: logged-in user can complete booking; guest still required to fill name/email/phone.

## Admin Bookings Table Icon Buttons — Complete ✅ (2026-07-14)

### What changed
- `components/admin/bookings/bookings-workspace.tsx` — Replaced text action buttons (View/Cancel/Complete/Delete) with a `flex gap-1` `IconButton` row: `EyeIcon` (view, default), `XCircleIcon` (cancel, `text-destructive`), `CheckCircleIcon` (complete, green), `Trash2Icon` (delete, `text-destructive`, `disabled` when `paymentStatus === "success"`).

### Verification
- `npx tsc --noEmit` — 0 errors; visual check confirms disabled delete on paid bookings.

## Admin Bookings Server-Side Pagination + Filtering — Complete ✅ (2026-07-14)

### What was built
- `getBookingsForAdmin` returns paginated + filtered rows (`count(distinct booking.id)` for total) — filters are SQL `WHERE` conditions, **not** client-side.
- `bookings-workspace.tsx` — `<Pagination page totalPages onPageChange={goToPage} />` (components/ui/pagination.tsx) renders after the table; `goToPage` preserves active filters in the URL, resets page to 1 when a filter changes.

### Verification
- Consecutive dates + multi-provider lists page correctly; filter change resets to page 1.

## "Both" Payment Mode — Complete ✅ (2026-07-14)

### What was built
- **`db/schema/services-schema.ts`** — `service.paymentMode` `$type<"upfront" | "pay_later" | "both">()` (migration 0023 applied; plain text column, no migration needed for the enum widening).
- **`validation/services.ts`** — `SERVICE_PAYMENT_MODES` now includes `"both"`; `ServiceInput` updated.
- **`db/query/services.ts`** — `ServiceRow` + `AdminBookingRow` include `"both"`.
- **`components/admin/services/service-editor-panel.tsx`** — Added "Both (customer chooses)" `SelectItem`.
- **`components/root/booking-details-form.tsx`** — When `paymentMode === "both"`, renders Pay now / Pay at appointment toggle (`paymentModeChoice`).
- **`actions/bookings.ts`** — `initiateBooking` accepts `paymentModeChoice`; `isUpfront = paymentMode === "upfront" || (paymentMode === "both" && paymentModeChoice === "upfront")`.
- All "actually paid" guards use `paymentStatus === "success"` alone.

### Migration note
- `drizzle/0022_illegal_silver_surfer.sql` — `validFrom`/`validUntil` text columns on `availability_template` + `availability_override` table (bounded recurrence + one-off overrides); `ProviderEditorPanel` Valid From/Until + One-Off Dates CRUD.
- `drizzle/0023_wooden_leper_queen.sql` — `booking.refundStatus` + `paymentMode` widening.

### Verification
- `npx tsc --noEmit` — 0 errors; booking flow tested for upfront / pay_later / both.

## Consult-Vet Skeleton Loaders — Complete ✅ (2026-07-14)

### What was built (server-component skeletons, mirror real layout)
- `app/(root)/consult-vet/page.tsx` — `ConsultVetSkeleton`: heading + grouped service-card sections in `grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`; replaces plain "Loading services…" Suspense fallback.
- `app/(root)/consult-vet/book/[serviceId]/page.tsx` — `BookServiceSkeleton`: back-button + heading + provider-card grid (avatar/name/bio) + slot-button groups.
- `app/(root)/consult-vet/book/[serviceId]/[slotId]/page.tsx` — `BookSlotSkeleton`: heading + `Card` with form-field skeletons (name/email/petName/notes/submit).
- All use the existing `Skeleton` (`animate-pulse`) component; responsive grids match the loaded content (mobile 1 col → xl 4 cols).

### Verification
- `npx tsc --noEmit` — 0 errors; `npm run build` — ◐ on all three consult-vet routes.

## Expired Time Slots Fix — Complete ✅ (2026-07-14)

### Bug
Past/unbookable slots could still appear as bookable because availability queries filtered only by a date-range lower bound (or `gte(startsAt, now)`), with no lead-time buffer, and `getOpenSlotsForBooking` derived its lower bound from an optional `from` arg (start-of-day would re-include past same-day slots).

### Fix
- **`db/query/services.ts`** — Added shared `const MIN_BOOKING_LEAD_MINUTES = 30` (next to `HOLD_EXPIRY_MINUTES`).
- **`getOpenSlots(providerId)`** (admin Open Slots preview) — replaced `gte(startsAt, now)` with `gt(startsAt, earliestBookable)` where `earliestBookable = now + 30min`.
- **`getOpenSlotsForBooking(providerId, from?, to?)`** (customer) — replaced `gte(startsAt, from ?? new Date())` with unconditional `gt(startsAt, earliestBookable)`; kept optional `from`/`to` as date-range bounds.
- Added `gt` to the drizzle-orm import.
- Admin historical views (`getBookingsForAdmin`) intentionally untouched.

### Edge cases verified
1. Slot within 30-min buffer → hidden on both surfaces. 2. Later-today slot past buffer → still shown. 3. Past slot → hidden on both surfaces. 4. Future-day slot → unaffected. 5. Customer + admin preview fixed consistently. 6. Timezone: `startsAt` naive server-local vs `new Date()` server-local — no UTC mismatch.

### Verification
- `npx tsc --noEmit` — 0 errors; `npm run build` — passes.

## Automated Slot Generation — Complete ✅ (2026-07-14)

### What was built
- **Per-provider error isolation** — `generateSlotsForAllProviders(daysAhead?)` in `lib/services/generate-slots.ts` now wraps each provider in try/catch; one provider's failure does not abort others. Returns `Record<id, result | { error }>`. Accepts optional `daysAhead` param (default `30`, preserved from existing `DAYS_AHEAD`).
- **Cron route** — `app/api/cron/generate-slots/route.ts`: protected by `Authorization: Bearer ${CRON_SECRET}` → 401 on bad auth; calls `generateSlotsForAllProviders()`, records a `slot_generation_run` row, returns JSON result. `export const dynamic = "force-dynamic"`.
- **`slot_generation_run` table** — `db/schema/services-schema.ts` + `drizzle/0024_brief_meteorite.sql`: `id` (text PK), `ran_at` (timestamp defaultNow), `success_count`, `failure_count`, `details` (jsonb). Query helpers: `recordSlotGenerationRun()`, `getLatestSlotGenerationRun()` in `db/query/services.ts` (uncached).
- **GitHub Actions workflow** — `.github/workflows/slot-generation.yml`: daily at `00:17 UTC` (off-peak, wide 30-day horizon safety margin), `workflow_dispatch` for manual testing. Uses `curl -f` (fails the run on non-2xx); requires repo secrets `APP_URL` + `CRON_SECRET`.
- **Admin visibility** — `app/admin/providers/page.tsx` fetches `getLatestSlotGenerationRun()` and passes `lastRun` to `ProvidersWorkspace`, which renders a status line: success (muted), failure (destructive), or "no runs yet". Client-only absolute timestamp via `mounted` guard avoids hydration mismatch.
- **Manual trigger preserved** — `triggerSlotGeneration` in `actions/services.ts` maps the new Record shape back to `{ providerId, generatedCount }[]`. Admin buttons unchanged.
- **Schema conventions** — text PK + `randomUUID()` (matches project convention, not `uuid()`). jsonb for `details`. 35 tables total.
- **Dev helper** — `npm run cron:slots` runs `scripts/trigger-slot-generation.mjs` (loads `.env` via dotenv, `fetch`es the endpoint with `Bearer $CRON_SECRET`). Cross-platform; avoids curl/PowerShell quoting.

### Edge cases verified
1. **Idempotency**: second consecutive run produces zero duplicate slots (`onConflictDoNothing`).
2. **Per-provider isolation**: one provider's template error → its failure logged/recorded, others still generated.
3. **Unauth**: request without `Authorization: Bearer <CRON_SECRET>` → 401.
4. **Manual buttons**: `triggerSlotGeneration()` returns same shape; admin buttons still work.
5. **Admin status**: reload `/admin/providers` → status line reflects latest run.
6. **Empty providers**: no active templates → run row `0/0`, no error.

### Verification
- `npx tsc --noEmit` — 0 errors; `npm run lint` — clean (only pre-existing warnings); `npm run build` — passes.

## Customer Self-Service — Booking Lookup + Cancellation — Complete ✅ (2026-07-14)

### What was built
- **Schema + migration 0025** — `booking.manage_token` (text, NOT NULL, UNIQUE) + `booking.confirmation_code` (text, NOT NULL) + index on `confirmation_code`. Migration backfills existing rows via `md5(random()::text || id::text)` for tokens and `upper(substring(...))` for codes.
- **Token/code generation** — `lib/services/booking-tokens.ts`: `generateManageToken()` (256-bit via `crypto.randomBytes(32).toString("hex")`), `generateConfirmationCode()` (6-char `A-Z0-9` via `crypto.randomInt`).
- **Booking creation** — `initiateBooking` (`actions/bookings.ts`) generates + stores `manageToken` + `confirmationCode` at insert time. Both pay_later and post-eSewa-callback paths covered.
- **Confirmation email** — `sendBookingConfirmationEmail` now includes "Booking reference: `CODE`" + manage link (`${APP_URL}/bookings/manage/${manageToken}`).
- **Confirmation page** — `app/(root)/consult-vet/confirmation/[bookingId]/page.tsx` now shows "Booking reference" row + "Manage booking" `Button asChild` linking to manage URL.
- **Shared cancellation** — `performBookingCancellation(bookingId)` extracted from `cancelBooking`; enforces 2-hour lead-time guard (`CANCEL_LEAD_MINUTES = 120`). Both admin `cancelBooking` and customer `cancelBookingByToken` call it. Admin flow unchanged; customer flow looks up booking by token, runs shared logic, sends best-effort cancellation email.
- **Manage page** — `app/(root)/bookings/manage/[token]/page.tsx` (Server Component, PPR): looks up booking by `manageToken`, shows service/provider/date/pet/price/payment/status/reference + refund note; renders `BookingManageActions` client component with conditional Cancel button (hidden when cancelled/completed or within 2h of appointment).
- **Find page** — `app/(root)/bookings/find/page.tsx` + `components/root/booking-find-form.tsx`: email + reference code form → `findBookingByConfirmation` action (rate-limited per email + IP via `lib/rate-limit.ts`) → direct redirect to manage page on match; generic "No booking found matching those details" on failure (no information leak).
- **Cancellation email** — `sendBookingCancellationEmail` (best-effort, private): service/provider/when/pet + manage link.
- **Rate limiter** — `lib/rate-limit.ts`: in-memory `Map<key, {count, resetAt}>`; `checkRateLimit(key, maxAttempts=5, windowMs=15min)` with lazy cleanup. Used by `findBookingByConfirmation` keyed by normalized email + IP.

### Files created
| File | Purpose |
|------|---------|
| `lib/services/booking-tokens.ts` | `generateManageToken()` + `generateConfirmationCode()` |
| `lib/rate-limit.ts` | In-memory rate limiter for find-by-confirmation |
| `drizzle/0025_military_mandrill.sql` | Migration: `manage_token` + `confirmation_code` columns |
| `app/(root)/bookings/manage/[token]/page.tsx` | Manage booking page (detail + cancel) |
| `app/(root)/bookings/find/page.tsx` | Find booking by email + reference code |
| `components/root/booking-manage-actions.tsx` | Client: Cancel button with transition |
| `components/root/booking-find-form.tsx` | Client: Find form with rate-limited search |

### Files changed
| File | Change |
|------|--------|
| `db/schema/services-schema.ts` | Added `manageToken` + `confirmationCode` columns + index to `booking` |
| `db/query/bookings.ts` | Added `getBookingByManageToken`, `findBookingByEmailAndCode`, `ManageBookingRow` type |
| `db/query/services.ts` | `getBookingConfirmation` now returns `manageToken` + `confirmationCode` |
| `actions/bookings.ts` | `initiateBooking` generates tokens; `sendBookingConfirmationEmail` includes manage link + code; extracted `performBookingCancellation`; `cancelBookingByToken` + `findBookingByConfirmation` + `sendBookingCancellationEmail` added |
| `app/(root)/consult-vet/confirmation/[bookingId]/page.tsx` | Shows booking reference + manage link |

### Verification
- `npx tsc --noEmit` — 0 errors; `npm run lint` — clean (only pre-existing warnings); `npm run build` — passes.
- New routes: `/bookings/manage/[token]` (PPR ◐), `/bookings/find` (static ○).

> **Correction (2026-07-15):** The in-memory `lib/rate-limit.ts` described above was **replaced** by a DB-backed limiter (migration `0027_*`): `rateLimitEntry` table + `checkRateLimitDb()` in `db/query/rate-limit.ts`. The find-booking rate limit is now a **1-minute** window (5 max attempts) keyed by normalized email **and** IP — see the "DB-Backed Rate Limiter" section below. `lib/rate-limit.ts` no longer exists.

## DB-Backed Rate Limiter (replaces in-memory) — Complete ✅ (2026-07-15)

### Why
The in-memory `Map` limiter from Stage B was process-local — it reset on every dev-server reload/HMR and didn't survive across server instances, so the find-by-confirmation throttle was effectively unenforced in practice. Moving it to the DB makes the limit durable and atomic.

### What was built
- **Schema + migration 0027** — `rate_limit_entry` table: `key` (text PK), `count` (integer, default 1), `reset_at` (naive `timestamp`, NOT NULL). Migration `drizzle/0027_*.sql` applied. (`lib/rate-limit.ts` deleted.)
- **`db/query/rate-limit.ts`** — `checkRateLimitDb(key, maxAttempts = 5, windowMs = 15min)`:
  - Atomic `insert … onConflictDoUpdate` — on conflict, resets `count`/`resetAt` if `reset_at <= now` else increments `count`. Uses naive-UTC string casts (`toISOString().slice(0,23)` → `::timestamp`), consistent with the server's Nepal (GMT+5:45) session timezone.
  - **Fails closed**: any DB error returns `false` (blocks rather than allows a bypass).
  - `cleanupExpiredRateLimits()` — deletes rows where `reset_at <= now` (housekeeping; not yet wired to a cron).
- **Usage** (`actions/bookings.ts` `findBookingByConfirmation`) — calls `checkRateLimitDb(rateLimitKeyEmail, 5, 60 * 1000)` **and** `checkRateLimitDb(rateLimitKeyIp, 5, 60 * 1000)` — a **1-minute** window, 5 attempts per key. On either hit, returns `{ success: false, reason: "rate_limited", message: "Too many attempts…" }`; the UI shows a longer `duration: 8000` toast.

### Files created / changed
| File | Change |
|------|--------|
| `db/schema/services-schema.ts` | Added `rateLimitEntry` table |
| `drizzle/0027_*.sql` | Migration: `rate_limit_entry` table |
| `db/query/rate-limit.ts` | `checkRateLimitDb` + `cleanupExpiredRateLimits` (new) |
| `lib/rate-limit.ts` | **Deleted** (superseded) |
| `actions/bookings.ts` | `findBookingByConfirmation` uses `checkRateLimitDb`, 1-min window |

### Verification
- `npx tsc --noEmit` — 0 errors; `npm run build` — passes.
- Runtime: hammering `/bookings/find` with the same email+IP >5 times within 1 min returns the rate-limited toast; correct email+code after cooldown succeeds.

## Booking Payment Method Display Fix — Complete ✅ (2026-07-15)

### Why
When a service has `paymentMode = "both"`, the admin bookings table + detail dialog printed "Both" because the customer's actual choice was never persisted — only the service-level config was read. Customers/admins couldn't tell whether a booking was paid upfront or pay-at-appointment.

### What was built
- **Schema + migration 0026** — `booking.payment_mode_choice` (`text`, `$type<"upfront" | "pay_later">()`, nullable). Backfilled from `service.payment_mode` (upfront→upfront, pay_later→pay_later, both→`pending_payment`?'upfront':'pay_later'`) via a correlated subquery. (Initial `UPDATE ... FROM` form failed in drizzle-kit; rewritten to an idempotent `ADD COLUMN IF NOT EXISTS` + correlated-subquery form.)
- **Persisted at creation** — `initiateBooking` now stores `paymentModeChoice: isUpfront ? "upfront" : "pay_later"`.
- **Queries** — `paymentModeChoice` returned by `getBookingsForAdmin`, `getBookingDetail`, `getBookingByManageToken`, `getBookingConfirmation`.
- **Shared label helper** — `lib/bookings/format.ts`: `formatPaymentMethod(choice, serviceMode?)` → `"Pay upfront" | "Pay at appointment" | "Both"` (falls back to service mode when choice is null).
- **Display updates**
  - Admin bookings table "Payment" cell → `formatPaymentMethod(b.paymentModeChoice, b.paymentMode)`.
  - Admin detail dialog "Payment Mode" row → same.
  - Manage page "Payment" row → `"{method} · {status}"` (e.g. "Pay upfront · Paid" / "Pay upfront · Payment failed" / "Pay at appointment").
  - Confirmation page "Payment" → `formatPaymentMethod` (upfront keeps the `eSewa/Online · Paid/Failed/Pending` detail).

### Files created
| File | Purpose |
|------|---------|
| `lib/bookings/format.ts` | `formatPaymentMethod` shared label helper |
| `drizzle/0026_fresh_vulcan.sql` | Migration: `payment_mode_choice` column + backfill |

### Files changed
| File | Change |
|------|--------|
| `db/schema/services-schema.ts` | Added `paymentModeChoice` column to `booking` |
| `actions/bookings.ts` | `initiateBooking` stores `paymentModeChoice` |
| `db/query/bookings.ts` | Added `paymentModeChoice` to `AdminBookingRow`, `ManageBookingRow`, `getBookingsForAdmin`, `getBookingDetail`, `getBookingByManageToken` |
| `db/query/services.ts` | `getBookingConfirmation` returns `paymentModeChoice` |
| `components/admin/bookings/bookings-workspace.tsx` | Table + detail dialog use `formatPaymentMethod` |
| `app/(root)/bookings/manage/[token]/page.tsx` | Payment row uses method + status |
| `app/(root)/consult-vet/confirmation/[bookingId]/page.tsx` | Payment row uses `formatPaymentMethod` |

### Verification
- `npx tsc --noEmit` — 0 errors; `npm run lint` — clean; `npm run build` — passes.
- Backfill verified: 20 existing bookings populated (12 cancelled/7 confirmed → `pay_later`, 1 pending_payment → `upfront`).

## Appointment Reminder Emails (Stage D) — Complete ✅ (2026-07-15)

### Why
Confirmed bookings had no automated pre-appointment touchpoint. Admins needed automated daily emails reminding customers of their upcoming appointment the next day.

### What was built
- **Schema + migration 0028** — `booking.reminder_sent_at` (nullable timestamp) + `reminder_email_run` table (mirrors `slot_generation_run` pattern: `id`, `ran_at`, `success_count`, `failure_count`, `details` JSONB).
- **Query helpers** (`db/query/bookings.ts`) — `getBookingsNeedingReminder(rangeStart, rangeEnd)` returns confirmed bookings with no `reminder_sent_at` in the range; `recordReminderEmailRun()` / `getLatestReminderEmailRun()` for run tracking.
- **Core function** (`lib/services/send-reminders.ts`) — `sendUpcomingAppointmentReminders()`: computes tomorrow's local date range (server-local `new Date(y,m,d+1,0,0)` convention), queries bookings, per-booking try/catch, sends email via `sendEmail`, writes `reminderSentAt` immediately on success. Returns `{sent, failed, skipped}`.
- **Admin action** (`actions/bookings.ts`) — `triggerReminderEmails()` admin-guarded, calls core fn, revalidates `/admin/providers`.
- **Cron route** (`app/api/cron/send-reminders/route.ts`) — Bearer-protected GET endpoint; calls core fn, records run via `recordReminderEmailRun`, returns `{ success, sent, failed, skipped }`.
- **GitHub Actions** (`.github/workflows/reminder-emails.yml`) — `cron: "15 2 * * *"` (02:15 UTC ≈ 08:00 Nepal) + `workflow_dispatch`; same `CRON_SECRET` + `APP_URL` secrets as slot generation.
- **Admin visibility** — `ProvidersWorkspace` displays last reminder run status line (sent/failed count) below the slot-generation line; fetched via `getLatestReminderEmailRun()` in `app/admin/providers/page.tsx` with `mounted` client guard.

### Files created
| File | Purpose |
|------|---------|
| `lib/services/send-reminders.ts` | `sendUpcomingAppointmentReminders()` core function |
| `app/api/cron/send-reminders/route.ts` | Cron GET endpoint (CRON_SECRET protected) |
| `.github/workflows/reminder-emails.yml` | GitHub Actions: daily 02:15 UTC schedule |
| `drizzle/0028_amused_thundra.sql` | Migration: `reminder_sent_at` column + `reminder_email_run` table |

### Files changed
| File | Change |
|------|--------|
| `db/schema/services-schema.ts` | Added `reminderSentAt` to `booking`; added `reminderEmailRun` table |
| `db/query/bookings.ts` | Added `getBookingsNeedingReminder`, `recordReminderEmailRun`, `getLatestReminderEmailRun`, `ReminderEmailRunRow` type; `randomUUID` + `isNull` + `reminderEmailRun` imports |
| `actions/bookings.ts` | Added `triggerReminderEmails` admin action; imported `sendUpcomingAppointmentReminders` |
| `app/admin/providers/page.tsx` | Fetched `getLatestReminderEmailRun()`; passes `lastReminderRun` prop |
| `components/admin/providers/providers-workspace.tsx` | Added `lastReminderRun` prop; renders reminder status line |

### Verification
- `npx tsc --noEmit` — 0 errors; `npm run lint` — no new issues; `npm run build` — passes.
- Migration applied manually via `psql -f drizzle/0028_amused_thundra.sql` — `drizzle-kit migrate` could not apply it because the `_journal.json` listed 0028 but the `__drizzle_migrations` table only had 14 hashes (journal/DB mismatch). Build output confirms `/api/cron/send-reminders` listed as dynamic route `ƒ`.
- End-to-end tested: moved a confirmed booking (`test-customer@example.com`) to tomorrow, triggered cron via `curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/send-reminders` → `{"success":true,"sent":1,"failed":0,"skipped":0}`; `reminder_sent_at` stamped; `reminder_email_run` row recorded; re-run idempotent (`sent:0`).

## Template-Edit Regeneration Safety (Stage F) — Complete ✅ (2026-07-16)

### Why
Editing an availability template (day/time/duration) left already-generated future slots permanently out of sync — stale unbooked slots kept showing, new slots never appeared, and bookings on old times had no surfacing. Automatic live-sync was ruled out (too risky); instead we give admins an explicit, safe Reconcile action plus a pre-save warning.

### What was built
- **Shared slot helper** (`lib/services/generate-slots.ts`) — Extracted `computeExpectedSlots(providerId, templates, overrides, blackouts, from, to)` and `computeExpectedStartsAtSet()` as pure helpers reused by BOTH `generateSlotsForProvider` (refactored to call them — output unchanged) AND `reconcileSlotsForProvider`. Exported `TemplateForSlots`, `OverrideForSlots`, `ExpectedSlot`, `BlackoutRange` types + `fetchBlackoutRanges()`.
- **`reconcileSlotsForProvider(providerId, daysAhead = 28)`** — Single `db.transaction`: fetches future slots (`getFutureSlots`) + booked slots (`getBookedSlotsForProvider`), computes expected set for the next `daysAhead` days, deletes stale **unbooked** slots (`is_booked = false AND is_blocked = false`, keyed by providerId+startsAt), inserts fresh expected slots via `onConflictDoNothing`. Booked slots are NEVER deleted or modified. Returns `{ removed, added, staleBookedSlots }` where `staleBookedSlots` = booked slots whose time no longer matches the schedule (surfaced for admin review via `getBookingBySlotId`).
- **Query layer** (`db/query/services.ts`) — Added `getFutureSlots(providerId, from?, to?)` (all future slots incl. booked/blocked) and `getBookedSlotsForProvider(providerId, from?, to?)` (booked only).
- **Booking lookup** (`db/query/bookings.ts`) — Added `getBookingBySlotId(slotId)` → `AdminBookingRow | null` (joins booking + slot + service + provider + user; returns `customerName`).
- **Admin action** (`actions/services.ts`) — `reconcileSlotsForProviderAction(providerId)` — `requireAdmin()`, calls `reconcileSlotsForProvider`, `revalidatePath("/admin/providers")`.
- **Pre-save warning** (`components/admin/providers/provider-editor-panel.tsx`) — Edit Template dialog computes `templateWarningCount` on open (count of `openSlots` on that `dayOfWeek`). When the admin changes `dayOfWeek` / `startTime` / `endTime` / `slotDurationMinutes` (NOT `isActive`), a destructive-look warning block shows: "You have N upcoming unbooked slot(s) generated from the current version of this template. Saving these changes won't automatically update them — you'll need to run 'Reconcile slots' afterward…".
- **Reconcile UI** — "Reconcile slots" button next to "Generate slots" opens a confirm `Dialog`, calls the action, then shows a result card (removed/added counts, or "No changes needed"). A persistent panel lists any stale booked slots (customer name + time) left untouched for manual review.

### Design decisions
- **No automatic live-sync** — changing a template only persists the template; slots are reconciled explicitly by the admin (per user decision). Prevents silent disruption of existing bookings.
- **Booked slots are immutable** — reconcile only ever deletes/inserts unbooked+unblocked slots; booked appointments are always preserved and flagged for review. This is the core safety guarantee.
- **Diff key = (providerId, startsAt)** — booking_slot has no templateId, so reconcile matches expected-vs-existing purely on the (provider, start-time) pair within the look-ahead window.
- **Reuses generate logic** — `computeExpectedSlots` is the single source of truth for "what slots should exist", so generate and reconcile can never drift apart.

### Files created
| File | Purpose |
|------|---------|
| (none new — extended existing files) | — |

### Files changed
| File | Change |
|------|--------|
| `lib/services/generate-slots.ts` | Extracted `computeExpectedSlots`/`computeExpectedStartsAtSet`/`fetchBlackoutRanges`; refactored `generateSlotsForProvider` to use them; added `reconcileSlotsForProvider` + exported types |
| `db/query/services.ts` | Added `getFutureSlots`, `getBookedSlotsForProvider` |
| `db/query/bookings.ts` | Added `getBookingBySlotId` |
| `actions/services.ts` | Added `reconcileSlotsForProviderAction` (admin) |
| `components/admin/providers/provider-editor-panel.tsx` | Pre-save `templateWarningCount` warning; Reconcile button + confirm dialog + result card + stale-booked panel |

### Verification
- `npx tsc --noEmit` — 0 errors; `npm run lint` — no new issues (fixed 2 unescaped-entity errors in warning text); `npm run build` — passes.
- **Programmatic test** (`tsx` script against `39c41752-…` provider, cleaned up after):
  - **Idempotency**: reconcile twice with no template changes → `{removed:0, added:0, staleBookedSlots:[]}` both times, slot count stable at 52.
  - **Change + reconcile**: Sunday template 09:00–17:00 → 10:00–18:00; reconcile removed 2 stale unbooked + added 4 correct; reported the 2 pre-existing booked Sunday slots as `staleBookedSlots` with customer names. Restore reconcile returned to baseline.
  - **Booked untouched**: booked a slot at 09:00 NPT (outside new 10:00–18:00 range); reconcile kept it (still exists + still booked + booking row intact) AND correctly reported it in `staleBookedSlots`. Slot count went 52 → 53, reverted to 52 after restore.

## Booking Analytics / Reporting (Stage G) — Complete ✅ (2026-07-16)

### Why
Admin had no business signal without querying the DB directly. This adds a lightweight `/admin/reports` view: summary stat cards + three breakdown tables, scoped to a selectable date range. Deliberately modest (no charts, no custom date-range picker, no export) per the task's "nice-to-have, low-priority" framing.

### What was built
- **`db/query/reports.ts`** — 4 functions, all filtering `booking.created_at` in `[dateFrom, dateTo]` (inclusive `>=`/`<=`) and using **real SQL aggregation** (`count()`, `SUM()`, `GROUP BY`, `FILTER (WHERE …)`) — no in-memory reduce:
  - `getBookingReportSummary(from, to)` → `{ totalBookings, completedBookings, cancelledBookings, totalRevenue, cancellationRate }`. `cancellationRate = total > 0 ? cancelled/total*100 : 0` (no divide-by-zero).
  - `getBookingsByService(from, to)` → `groupBy(serviceId, service.name)`, ordered by revenue DESC.
  - `getBookingsByProvider(from, to)` → `groupBy(providerId, provider.name)`, ordered by bookingCount DESC.
  - `getBookingsByStatus(from, to)` → `groupBy(status)`, ordered by count DESC.
  - All uncached (admin-only, frequently-changing data → caching would mislead).
- **Revenue definition** (the number people care about): a booking counts toward revenue only if `(transaction_ref IS NOT NULL AND status IN ('confirmed','completed'))` OR `(payment_mode_choice = 'pay_later' AND status = 'completed')`. Excludes `cancelled` (refund owed — would overstate) and `pending_payment` (payment never captured). Revenue uses `service.price` joined by `serviceId`.
- **Known limitation (documented)**: `booking` stores **no price snapshot** — only `serviceId`/`paymentModeChoice`/`transactionRef`/`status`/`refundStatus`. So revenue reflects the **current** service price, not necessarily the price at booking time if the price changed since. Flagged in a code comment (the `REVENUE_CASE` in `db/query/reports.ts`) AND surfaced in the UI as a muted note under the cards.
- **`lib/format-currency.ts`** — `formatCurrency(amount, currency="NPR")` using a `CURRENCY_SYMBOLS` map + `Intl.NumberFormat` (2 decimals). Avoids hardcoding the symbol in the reports UI; defaults to NPR.
- **`app/admin/reports/page.tsx`** — Server Component + `<Suspense>` (mirrors `app/admin/providers/page.tsx`). Reads `?range=` searchParam (default `30d`), computes `[from, to]` for presets `7d`/`30d`/`90d`/`this_month`, runs the 4 queries in `Promise.all`, passes to the workspace.
- **`components/admin/reports/reports-workspace.tsx`** — Client workspace: `Select` preset control (`router.push("/admin/reports?range=…")` via `useTransition`); 5 stat cards (Total Bookings, Completed, Cancelled, Revenue, Cancellation Rate); 3 `Table`s (by Service / by Provider / by Status), each sorted DESC, each with an empty-state row ("No bookings in this period") when zero. Muted revenue-limitation note.
- **`constants/index.ts`** — Added `Reports` entry (`BarChart3Icon`) to the `booking` admin nav group.

### Files created
| File | Purpose |
|------|---------|
| `db/query/reports.ts` | 4 aggregate report queries + shared `REVENUE_CASE` SQL |
| `lib/format-currency.ts` | `formatCurrency(amount, currency?)` helper |
| `app/admin/reports/page.tsx` | Server Component, preset → range → queries |
| `components/admin/reports/reports-workspace.tsx` | Stat cards + 3 tables + preset `<Select>` |

### Files changed
| File | Change |
|------|--------|
| `constants/index.ts` | Added `Reports` to `booking` nav group (`BarChart3Icon`) |

### Verification
- `npx tsc --noEmit` — 0 errors; `npm run lint` — 0 new issues; `npm run build` — passes (`/admin/reports` listed ◐).
- **Programmatic tests** (`tsx` scripts against live DB, cleaned up after):
  - **TEST 1 (all-time revenue rule)**: `getBookingReportSummary` over all bookings → `totalBookings:23, completedBookings:1, cancelledBookings:15, totalRevenue:1000, cancellationRate:65.2`. Hand-verified: 5 paid bookings × 200 (Pet Gromming) = 1000. ✓
  - **TEST 2 (controlled revenue rule, read-only CTE)**: dataset of 5 statuses → only `confirmed+txn`, `completed+txn`, `completed+pay_later` counted; `pending_payment+txn` and `cancelled+txn` excluded. Expected revenue 3×price, got 3×price. `REVENUE RULE PASS: true`. ✓
  - **TEST 3 (empty range)**: `2030` window → `total:0, revenue:0`. `EMPTY PASS: true`. ✓
  - **TEST 4 (inclusive boundaries)**: `>=`/`<=` on exact timestamps — no off-by-one. ✓
  - **Real app queries** (`getBookingsByService/Provider/Status`) returned consistent grouped rows; `byStatus` counts summed to `summary.totalBookings`. ✓
- **Browser test** (agent-browser, logged in as admin): `/admin/reports?range=30d` rendered — heading "Booking Reports", range label "6/16/2026 – 7/16/2026", 5 stat cards (Total 23 / Completed 1 / Cancelled 15 / Revenue रु1,000.00 / Cancellation Rate 65.2%), 3 tables with correct rows (Pet Gromming 20/रु1,000.00, Dr. BIbash Limbu 20/रु1,000.00, status counts 7/1/15), revenue-limitation note present. Switching preset `30d → 7d` updated the range to "7/9/2026 – 7/16/2026" and recomputed — confirming preset switching changes numbers. Currency rendered via NPR symbol (रु), not hardcoded.

## DB-Backed Shopping Cart — Stage 1: Guest + User Cart System — Complete ✅ (2026-07-17)

### Why
The cart was split: logged-in users had a DB-backed cart, but guest users relied entirely on localStorage. This meant guest carts vanished on browser clears, device switches, and couldn't merge cleanly on login. Stage 1 unifies both into a single DB-backed system using httpOnly cookies for guest identity.

### What was built
- **Schema** (`db/schema/cart-order-schema.ts`) — Extended existing `cart` table: `userId` made nullable (was NOT NULL UNIQUE), `guestSessionId` (text, nullable) added, partial unique index `cart_userId_idx` on `userId WHERE userId IS NOT NULL`, CHECK constraint `(userId IS NOT NULL) <> (guestSessionId IS NOT NULL)` enforcing exactly one identity, indexes on `guestSessionId` and `cart.createdAt`.
- **Migration** (`drizzle/0029_hesitant_zuras.sql`) — Applied: ALTERs `userId` nullable, drops old unique constraint, adds `guestSessionId`, CHECK, and indexes.
- **Guest cookie** (`lib/cart-cookie.ts`) — `getGuestSessionId()`, `ensureGuestSessionId()`, `clearGuestSessionCookie()` using `next/headers` `cookies()`. Cookie: `wch_guest_cart`, httpOnly, secure in production, sameSite lax, 90-day maxAge, path `/`.
- **Query layer** (`db/query/cart.ts`) — `resolveIdentity()` (session → userId, else guestSessionId from cookie), `getCartForIdentity()`, `getOrCreateCart()`, `getCartWithItems()` (live price from `productVariant.salePrice ?? productVariant.price`, no price stored on cart_item), `getCartItemOwner()` (ownership verification), `mergeGuestCartIntoUser()` (transactional: reassign cart or combine quantities for matching product+variant pairs).
- **Auth plugin** (`lib/auth-plugins/cart-merge.ts`) — `cartMergePlugin` with `hooks.after` detecting sign-in paths and attempting server-side merge via `auth.api.getSession()` + `mergeGuestCartIntoUser()`. Wired into `lib/auth.ts` plugins array before `nextCookies()`.
- **Validation** (`validation/cart.ts`) — `addToCartSchema`, `updateCartItemQuantitySchema`, `removeCartItemSchema` (Zod). Exported from `validation/index.ts`.
- **Server actions** (`actions/cart.ts`) — Full rewrite: `getCart()`, `addToCart()` (stock check, variant-aware upsert), `updateCartItemQuantity()` (ownership verified, qty ≤ 0 deletes), `removeCartItem()`, `clearCart()`, `mergeGuestCart()` (reads httpOnly cookie from request headers). All return `{ success, message }`. Guest or user identity resolved server-side on every call.
- **Cart context** (`components/root/cart-context.tsx`) — Rewritten: no more localStorage. Guests go through DB via httpOnly cookie (server creates cart, writes cookie). Merge triggered on `user?.id` transition from null to real. Optimistic updates after server action resolves.
- **Cart page** (`app/(root)/cart/page.tsx` + `app/(root)/cart/cart-view.tsx`) — Full `/cart` page: item cards with product image, name, variant, live price, quantity stepper, remove button, order summary with subtotal + checkout link. Loading skeleton, empty state with "Continue Shopping" link.

### Files created
| File | Purpose |
|------|---------|
| `lib/cart-cookie.ts` | httpOnly guest session cookie utilities |
| `db/query/cart.ts` | Identity resolution, cart CRUD, live pricing, merge logic |
| `lib/auth-plugins/cart-merge.ts` | Better Auth server-side merge plugin |
| `validation/cart.ts` | Zod schemas for cart actions |
| `app/(root)/cart/page.tsx` | Cart page (server component shell) |
| `app/(root)/cart/cart-view.tsx` | Cart page client component (items, stepper, summary) |

### Files changed
| File | Change |
|------|--------|
| `db/schema/cart-order-schema.ts` | Nullable `userId`, `guestSessionId`, CHECK constraint, partial unique index, indexes |
| `lib/auth.ts` | `cartMergePlugin` added to plugins array |
| `actions/cart.ts` | Full rewrite: dual identity (guest cookie + user), Zod validation, ownership verification |
| `validation/index.ts` | Added cart schema re-exports |
| `components/root/cart-context.tsx` | Full rewrite: DB via httpOnly cookie for guests, merge on login |
| `drizzle/0029_hesitant_zuras.sql` | Migration: schema changes |

### Files deleted
| File | Reason |
|------|--------|
| `lib/cart.ts` | Dead localStorage guest cart code — no remaining imports |

### Key design decisions
- **Extended existing schema** rather than creating fresh — `cart` + `cart_item` tables already existed with `text` PKs
- **CHECK constraint** enforces exactly one identity: `(userId IS NOT NULL) <> (guestSessionId IS NOT NULL)`
- **Partial unique index** on `userId WHERE userId IS NOT NULL` — multiple guest carts allowed, one user cart
- **httpOnly cookie** over localStorage — prevents XSS theft of guest session, persists across tabs
- **Live pricing** — price never stored on `cart_item`, always computed from `productVariant.salePrice ?? productVariant.price`
- **Transactional merge** — `mergeGuestCartIntoUser()` runs in a single `db.transaction()`: reassigns cart if user has no existing cart, combines quantities for matching product+variant pairs, deletes guest cart
- **Dual merge path** — client-side (cart context on user login detection) is primary; auth plugin is safety net
- **Ownership verification** — all mutations verify `cart.userId` or `cart.guestSessionId` matches the caller's identity

### Verification
- `npx tsc --noEmit` — 0 errors in new files (pre-existing `never` type errors unchanged)
- `npm run lint` — 0 warnings/errors in new files (36 total problems, all pre-existing)
- `lib/cart.ts` deleted — grep confirmed zero code imports

## Product Buy Now — Stage 2 Complete ✅ (2026-07-17)

### What was built
- **Stateless, URL-driven Buy Now path** — clicking "Buy Now" on the product detail page navigates to `/checkout?mode=buy-now&productId=...&variantId=...&quantity=...` without ever writing to the cart.
- **Checkout page branches** by `mode` query param: `buy-now` → read-only `<BuyNowSummary>` (guest OK, no auth required); absent → existing `<CheckoutForm>` (auth required, cart-based).
- **Server-side revalidation** — `<BuyNowSummary>` re-fetches product/variant/image from DB, verifies `isActive`, checks `stockQuantity >= requestedQty`, computes live price (`salePrice ?? price`). URL price/tampering is ineffective.
- **Guest support** — `mode=buy-now` bypasses the auth gate; no session required.
- **Clear error states** — missing params, invalid quantity, product/variant not found, inactive, out-of-stock, insufficient stock — all return descriptive error messages with "Continue Shopping" link.

### Files modified
| File | Change |
|------|--------|
| `components/root/product-detail-client.tsx` | `handleBuyNow` rewired: no `addItem` call; builds `URLSearchParams` and navigates; adds client sanity check on qty |
| `app/(root)/checkout/page.tsx` | Accepts `searchParams`; branches `mode=buy-now` → `<BuyNowSummary>`; auth gate kept only for cart path |
| `components/root/buy-now-summary.tsx` | **New** — async server component: validates params, queries DB, checks availability/stock, renders read-only summary |
| `context/ui-registry.md` | Product detail section updated: Buy Now button row, pattern notes reflect DB cart + query-param navigation |
| `context/progress-tracker.md` | This entry |

### Key design decisions
- **No new DB tables or schema** — Buy Now is a stateless handoff; no "checkout intent" or session tracking needed
- **Never touches cart** — `handleBuyNow` does not call `addItem`; `BuyNowSummary` queries `productVariant`/`product`/`productImage` only
- **Live pricing** — same `salePrice ?? price` rule as cart (`db/query/cart.ts:107–110`)
- **Stock check** — mirrors `addToCart`'s logic (`actions/cart.ts:70–105`)
- **Format currency** — uses `formatCurrency()` from `lib/format-currency.ts` with product's `currency` from DB
- **Read-only for Stage 2** — no `placeOrder` call; "Place Order" deferred to Stage 3
- **Cart path unaffected** — existing `<CheckoutForm>` + auth gate unchanged for logged-in users

### Verification
- `npx tsc --noEmit` — 0 errors in new/changed files
- `npx eslint` — 0 warnings/errors in new/changed files
- Manual: add item to cart → Buy Now different product → cart unchanged
- Manual: tamper URL qty/productId → error state (not fake price)
- Manual: guest Buy Now → arrives at summary without login
- Manual: deactivated product → Buy Now URL → error state

## Next Steps
1. Customer "My Bookings" view (list + re-pay for `pending_payment`) under `/user/dashboard/bookings`
2. Provider/owner booking dashboard (list their own bookings, mark completed)
3. Admin dashboard with analytics (stat cards + recent bookings) — `app/admin/dashboard` still placeholder
4. (fix pre-existing) `actions/check-email.ts:57-93` — `domainHasMailServer` fails closed on DNS/GitHub errors; `require()` at line 35 throws in ESM runtime
5. P4 NavUser in admin sidebar, P5 Footer, P6 Forgot password, P7 User account pages

---

## Order + Payment — Stage 3 Complete ✅ (2026-07-18)

### What was built
- **Dual-source order placement** — `placeOrder()` handles both `mode: "cart"` (reads cart from DB, requires identity) and `mode: "buy-now"` (single item from URL params, no cart).
- **Dual payment mode** — Customer chooses **Upfront eSewa** (→ `pending_payment` → gateway redirect → callback → `confirmed`) or **Pay on Delivery/COD** (→ `confirmed` immediately).
- **Guest + logged-in support** — `resolveIdentity()` resolves session → userId or guest cookie. `superRefine` enforces exactly one of `userId` or guest fields (name, email, phone).
- **Schema extensions** — `order` table: `orderNumber` (unique, `WCH-YYYY-XXXXXXXX`), `guestName/guestEmail/guestPhone` (nullable), `subtotal`, `paymentMode` (`upfront`|`pay_on_delivery`), `transactionRef`, `refundStatus`. `userId` now nullable with `SET NULL`. Status enum typed: `pending_payment|confirmed|cancelled|completed`. Old `paymentMethod`/`paymentStatus` columns removed.
- **New `orderPayment` table** — Mirrors `paymentTransaction` but keyed by `orderId` (not `bookingId`). Fields: `gateway`, `transactionRef` (unique), `status`, `amount`, `currency`, `gatewayMetadata` (jsonb).
- **eSewa callback for orders** — `app/api/orders/esewa/callback/route.ts` mirrors the booking callback: extracts `transaction_uuid` from `data` base64 or `ref` param, looks up by `transactionRef` or orderId, delegates to `handleEsewaOrderCallback`.
- **Stock handling** — Atomic decrement with `.for("update")` + conditional `WHERE stockQuantity >= qty`. On eSewa failure: stock restored in callback (mirrors booking slot release pattern).
- **Simulated payment page** — `app/(root)/orders/payment/[transactionRef]/page.tsx` + `OrderSimulatedPaymentForm` component — local mock of eSewa when no credentials are configured.
- **eSewa redirect component** — `<EsewaRedirect>` shared POST form auto-submit (renders hidden form, auto-submits on mount via `useEffect`).
- **Checkout address form** — `<CheckoutAddressForm>` with inline fields (fullName, phone, email, streetAddress, city, state, pinCode, notes). `collectAddressForm()` helper reads values from DOM by id. *(Replaced in Stage 4 — see below.)*
- **Cart checkout form updated** — Now includes inline address fields + `<RadioGroup>` payment mode selector (Pay on Delivery / eSewa Upfront). Handles eSewa redirect via `<EsewaRedirect>`.
- **Buy Now checkout form** — `<BuyNowCheckoutForm>` is a full client-side checkout (server-revalidated item + address form + payment mode + placeOrder call).
- **Buy Now summary refactored** — `<BuyNowSummary>` now a thin server component that validates/revalidates then delegates to `<BuyNowCheckoutForm>`.
- **Order confirmation page relaxed** — Guest orders (userId=null) are now viewable without auth. Shows `orderNumber` instead of UUID slice. Uses `formatCurrency()`.
- **Order email** — `sendOrderConfirmationEmail()` mirrors booking email pattern: try/catch sendEmail, never fails the order. Includes order number, items, total, payment mode, address.

### Files created
| File | Purpose |
|------|---------|
| `validation/orders.ts` | `orderAddressSchema` + `placeOrderSchema` with guest-vs-auth `superRefine` |
| `lib/orders/order-number.ts` | `generateOrderNumber()` — `WCH-YYYY-XXXXXXXX` random base36 |
| `app/api/orders/esewa/callback/route.ts` | eSewa callback for order payments |
| `app/(root)/orders/payment/[transactionRef]/page.tsx` | Simulated eSewa payment page |
| `components/root/order-simulated-payment-form.tsx` | Pay/Cancel buttons for simulated payment |
| `components/root/checkout-address-form.tsx` | Shared address form + `collectAddressForm()` DOM reader |
| `components/root/esewa-redirect.tsx` | Shared POST form auto-submit for eSewa redirect |
| `components/root/buy-now-checkout-form.tsx` | Full client checkout for Buy Now path |
| `components/ui/radio-group.tsx` | shadcn RadioGroup (installed via CLI) |

### Files modified
| File | Change |
|------|--------|
| `db/schema/cart-order-schema.ts` | Extended `order` table (new columns, nullable userId), added `orderPayment` table + relations |
| `db/query/orders.ts` | Updated `OrderWithItems` type for new columns, added `getOrderByNumber()`, ordering `DESC` |
| `actions/orders.ts` | Full rewrite: dual-source `placeOrder()` (cart/buy-now), dual payment (eSewa/COD), `handleEsewaOrderCallback()`, `sendOrderConfirmationEmail()` |
| `validation/index.ts` | Added `orderAddressSchema`, `placeOrderSchema` exports |
| `components/root/checkout-form.tsx` | Added inline address fields, `<RadioGroup>` payment mode, eSewa redirect handling |
| `components/root/buy-now-summary.tsx` | Refactored to thin server component delegating to `<BuyNowCheckoutForm>` |
| `app/(root)/orders/[id]/confirmation/page.tsx` | Relaxed auth gate (guest OK when userId=null), shows `orderNumber`, uses `formatCurrency()` |
| `app/(root)/checkout/page.tsx` | No change — Stage 2 branching already correct |

### Key design decisions
- **Payment model**: Customer chooses upfront eSewa (→ pending_payment → callback) or COD (→ confirmed immediately). Matches booking system's `paymentModeChoice` pattern.
- **Schema style**: Match existing — `text` ids, `numeric(10,2)` prices as strings, `text` columns (not enum), optional camelCase in `dbCredentials`.
- **Payment store**: New `orderPayment` table (mirrors `paymentTransaction` but keyed by `orderId`). Old `paymentTransaction` remains booking-only.
- **eSewa reuse**: `getActivePaymentGateway()` + `EsewaGateway` from `lib/payments/`. `InitiatePaymentInput.bookingId` is reused for orderId.
- **Cart clearing**: COD clears cart inside the order transaction (order confirmed immediately — safe). Upfront eSewa does NOT clear cart at creation — cleared in the eSewa callback on successful payment only, using the `sourceCartId` stored on the order row. Buy Now never touches cart. Cart cache tags (`cart`, `cart-${userId}`) invalidated on both paths. *(Fixed in hotfix — see below.)*
- **Stock restore on failure**: `handleEsewaOrderCallback` restores stock for each item on payment failure (mirrors booking slot release).
- **Order number**: `WCH-YYYY-XXXXXXXX` random base36 — collisions astronomically unlikely, no retry logic needed.
- **Email**: Best-effort (try/catch around `sendEmail`), never blocks the order flow.

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new warnings/errors (3 pre-existing errors in unrelated files)
- DB migration applied via direct SQL (drizzle-kit `db:push` requires interactive TTY for column type changes)
- Schema verified: `order` table has all 19 columns, `order_payment` table has 10 columns

### Cart-Clearing Bug Fix (2026-07-19)

**Bug**: `placeOrder` cleared `cartItem` unconditionally for cart mode (line 226-228), inside the order transaction — even for upfront eSewa orders (status `pending_payment`). If the customer abandoned/failed eSewa payment, the cart was already wiped despite no sale being confirmed. Secondary issue: cart cache tags were never invalidated after clearing, so the cart drawer could show stale items.

**Fix** (3 files):
- `db/schema/cart-order-schema.ts`: Added nullable `sourceCartId: text("source_cart_id")` to `order` table. Stores the exact `cartId` that sourced the order items — used by the callback to clear the right cart on success.
- `actions/orders.ts`: 
  - `placeOrder` now sets `sourceCartId: data.mode === "cart" ? cartId : null` on the order row.
  - Cart clear only happens for COD (`!isUpfront`), inside the transaction. Upfront path does NOT clear cart at creation.
  - Post-transaction: revalidates `cart` and `cart-${userId}` tags on COD success.
  - `handleEsewaOrderCallback` success branch: clears `cartItem` where `eq(cartItem.cartId, existing.sourceCartId)`, then revalidates cart tags. Only runs on payment confirmation — never on failure/abandonment.
- SQL migration: `ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "source_cart_id" text;`

**Verified behavior**:
1. COD cart order → cart cleared in tx, cart tags invalidated → drawer empties. ✅
2. Cart with 3 items → order captures exactly those 3 → cart cleared by same `cartId`. ✅
3. Buy Now → `sourceCartId` null, cart never touched. ✅
4. Stock rejection / validation error → tx rollback → cart intact. ✅
5. Upfront eSewa failure/abandonment → cart preserved (only cleared on success in callback). ✅

**DB-only fix only — UI still stale** *(See "Client-Side Cart Reset Fix" below for the UI side.)*

### Client-Side Cart Reset Fix (2026-07-19)

**Bug A (COD — UI doesn't update after order):** DB cart is correctly cleared, but the header badge / cart drawer / `/cart` page all show stale items. Root cause = **stale client-side state, not stale server cache**. All cart UI reads from `CartProvider` (`useCart()` in `cart-context.tsx`), which only re-fetches on mount/login or its own mutations — never after an external order mutation. The `revalidateTag("cart")` calls in `actions/orders.ts` are no-ops because the read path `getCartWithItems` (`db/query/cart.ts`) has no `cacheTag`/`cacheLife`/`"use cache"` — there's nothing subscribed to that tag. `router.refresh()` alone is insufficient (doesn't re-run mount-only `useEffect`).

**Bug B (eSewa — UI not updated after simulated payment):** `OrderSimulatedPaymentForm` does `router.push` to confirmation after callback success — no client cart reset. Real eSewa uses `NextResponse.redirect` (full page load → `CartProvider` remounts → refetches → empty), so only the simulated path is affected.

**Fix** (2 files):
- `components/root/checkout-form.tsx`: Destructure `clearCart` from `useCart()`. After COD success (no `redirectUrl`), call `await clearCart()` before `router.push` — immediately empties `CartProvider` state (header badge = 0, drawer empty, `/cart` empty via normal navigation). The server `clearCart()` is a harmless no-op delete (DB already empty from transaction). No `router.refresh()` needed.
- `components/root/order-simulated-payment-form.tsx`: Import `useCart`, destructure `clearCart`. After `handleEsewaOrderCallback` returns success, call `await clearCart()` before `router.push`. On failure (`CANCELED`): do NOT call `clearCart()` — cart stays intact in both DB and UI.

**Root cause report:** The UI-not-updating is **stale client-side React state**, not stale Server Component cache. The cart UI is 100% client-context-driven (`useCart()`), the read path is untagged (so `revalidateTag` is a no-op), and `CartProvider` is never notified after an order. The same fix (reset context client-side after order) must be applied at every order-placement site. Real eSewa is safe (top-level redirect → full reload → `CartProvider` remounts → shows empty). Follow-up: tag `getCartWithItems` with `cacheTag`/`cacheLife` so `revalidateTag` becomes effective for any future Server Component cart reads.

---

## Order + Payment — Stage 4: Client-Side Checkout Validation ✅ (2026-07-19)

### What was built
- **`useAddressForm()` hook** — New custom hook in `components/root/checkout-address-form.tsx` returning `useForm<OrderAddressInput>` configured with `zodResolver(orderAddressSchema)`. Shares the **exact same zod schema** (`orderAddressSchema`) the server uses in `placeOrderSchema.shippingAddress`. Single source of truth for address validation.
- **`CheckoutAddressForm` converted to shadcn Form** — Now accepts `{ form: ReturnType<typeof useAddressForm>, disabled? }` and renders `<Form>` → `<FormField>`/`<FormItem>`/`<FormLabel>`/`<FormControl>`/`<FormMessage>` for every field (fullName, phone, email, streetAddress, city, state, pinCode, notes). Per-field errors display inline via `<FormMessage>` (no more generic "fill all fields" toast).
- **Removed `collectAddressForm()`** — The old DOM-reader helper (read values by `id`) was deleted. The parent now owns the form state and reads validated values from `handleSubmit(values)`.
- **`CheckoutForm` (cart path) updated** — Creates `addressForm = useAddressForm()`, renders `<CheckoutAddressForm form={addressForm} />`, replaces `handleSubmit(e)` + `collectAddressForm()` with `addressForm.handleSubmit(async (values) => {...})`. Address is Zod-validated client-side BEFORE `placeOrder` runs. Added `noValidate` to `<form>`.
- **`BuyNowCheckoutForm` (buy-now path) updated** — Same treatment: `useAddressForm()` → `<CheckoutAddressForm form={addressForm} />` → `addressForm.handleSubmit`.
- **Defense-in-depth retained** — Server still runs full `placeOrderSchema` (address + mode/cartId + payment + identity `superRefine`). Client validates only the address shape; identity/mode rules stay server-only.

### Files modified
| File | Change |
|------|--------|
| `components/root/checkout-address-form.tsx` | Added `useAddressForm()` hook; converted `<CheckoutAddressForm>` to shadcn `<Form>`/`<FormField>`; removed `collectAddressForm()` + internal `useState` |
| `components/root/checkout-form.tsx` | Use `useAddressForm()` + `<CheckoutAddressForm form={addressForm} />`; submit via `addressForm.handleSubmit`; removed inline `<Input>`/`<Label>` + `collectAddressForm` import |
| `components/root/buy-now-checkout-form.tsx` | Same treatment as `checkout-form.tsx`; removed inline `<Input>`/`<Label>` + `collectAddressForm` import |

### Key design decisions
- **Shared schema**: Both client (`orderAddressSchema` via `zodResolver`) and server (`placeOrderSchema.shippingAddress`) use the identical `orderAddressSchema`. No duplication, no drift.
- **`email` stays optional**: `orderAddressSchema.email` is `.optional()` (address contact). Order identity for guests lives in `guestName`/`guestEmail`/`guestPhone` (server `superRefine`), which is a separate concern — intentionally NOT client-validated.
- **Pattern match**: Mirrors `booking-details-form.tsx` — `useForm` + `zodResolver` + `FormField` rendering. Consistency with the rest of the codebase.

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new warnings/errors (3 pre-existing errors in unrelated files: `product-picker-dialog.tsx`, `providers-workspace.tsx`, `booking-details-form.tsx`)
- Manual flow: empty submit now shows per-field `<FormMessage>` errors (e.g. "Full name is required"); only valid submissions reach `placeOrder`.

## Cart-Clearing UI Fix — eSewa + Defense-in-Depth — Complete ✅ (2026-07-19)

### What was built
Three targeted fixes to close the remaining eSewa cart-clear gap and make the `revalidateTag` calls effective:

1. **Gateway redirect URL fix** (`lib/payments/esewa-gateway.ts:56`): Changed simulated-mode `redirectUrl` from `/consult-vet/payment/${transactionRef}` → `/orders/payment/${transactionRef}`. The old URL routed the order test-payment step to the booking payment page, which would call `handleEsewaBookingCallback` instead of `handleEsewaOrderCallback` — the simulated order flow was unreachable.

2. **Client-side cart clear on eSewa return** (`components/root/cart-clear-on-order-return.tsx`, new): `"use client"` component that calls `useCart().clearCart()` on mount, gated by **both** `sourceCartId` present **AND** `order.status === "confirmed"` **AND** `paymentMode === "upfront"`. One-shot via `sessionStorage` key per `orderId` so it never re-clears on re-visits or wipes a later cart. Buy Now (`sourceCartId = null`) → no-op; abandoned eSewa (`pending_payment`/`cancelled`) → gate fails → cart kept.

3. **Rendered on confirmation page** (`app/(root)/orders/[id]/confirmation/page.tsx`): `<CartClearOnOrderReturn>` rendered inside `OrderContent` after the payment-mode line, receiving `order.sourceCartId`, `order.status`, and `order.paymentMode` as props.

4. **`OrderWithItems` type** (`db/query/orders.ts`): Added `sourceCartId: string | null` to the type so the confirmation page can access it.

> **Note**: `cacheTag("cart")` on `getCartWithItems` was attempted but removed — Next.js 16 requires `cacheTag()` inside a `"use cache"` function, and `getCartWithItems` is called from server actions (not Server Components). The client-side `clearCart()` calls are the effective mechanism; `revalidateTag("cart")` in server actions remains a no-op for this path but doesn't cause errors.

### Cart-clearing coverage matrix (complete)

| Order path | DB clear | Client UI clear | Mechanism |
|---|---|---|---|
| COD cart order | `actions/orders.ts:227` in tx | `checkout-form.tsx:72` `await clearCart()` | Context reset before `router.push` |
| Upfront eSewa (simulated) | `actions/orders.ts:352` in callback | `order-simulated-payment-form.tsx:35` `await clearCart()` | Context reset before `router.push` |
| Upfront eSewa (real return) | `actions/orders.ts:352` in callback | `CartClearOnOrderReturn` on confirmation page | Gate: `sourceCartId` + `confirmed` + `upfront`, one-shot via `sessionStorage` |
| Buy Now (any payment) | Never touched | `CartClearOnOrderReturn` → no-op (`sourceCartId = null`) | N/A |

### Files created
| File | Purpose |
|------|---------|
| `components/root/cart-clear-on-order-return.tsx` | Client cart-clear on order confirmation page (gated) |

### Files changed
| File | Change |
|------|--------|
| `lib/payments/esewa-gateway.ts` | Simulated redirect URL: `/consult-vet/payment/` → `/orders/payment/` |
| `db/query/orders.ts` | Added `sourceCartId: string \| null` to `OrderWithItems` type |
| `app/(root)/orders/[id]/confirmation/page.tsx` | Render `<CartClearOnOrderReturn>` with order props |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 36 problems (3 errors, 33 warnings), all pre-existing, no new issues

## Order Confirmation Page — Status-Aware Branching — Complete ✅ (2026-07-19)

### Bug
The order confirmation page (`app/(root)/orders/[id]/confirmation/page.tsx`) always rendered "Order Confirmed!" with the success view regardless of the order's actual `status` in the database. Cancelled/failed eSewa payments showed the success state (icon, heading, items, total, shipping address) as if the order succeeded. The `?status=failed` query param set by the eSewa callback redirect was never read.

The DB-side callback (`handleEsewaOrderCallback` in `actions/orders.ts:366-388`) correctly sets `order.status = "cancelled"`, restores stock, and does NOT clear the cart — the bug was purely in the UI layer.

### What was built
**Status-aware confirmation page** with three branches:

1. **Failure view** (`order.status === "cancelled"`, or `pending_payment` + `?status=failed`):
   - `<XCircleIcon>` in `bg-destructive/10` circle with `text-destructive`
   - "Payment Not Completed" heading
   - "Your payment was not completed. Your order has not been placed and you have not been charged." message
   - Order number shown as reference (for support/contact)
   - "Try Again" button → `/cart` (cart still has items since it was never cleared for this order)
   - "Continue Shopping" link → `/`
   - No order items, shipping address, or total shown (the order is cancelled — none of that happened)
   - `<CartClearOnOrderReturn>` NOT rendered (no-op anyway, cleaner to skip)

2. **Pending view** (`order.status === "pending_payment"` with no failure hint):
   - `<Loader2Icon>` with `animate-spin` in `bg-muted` circle
   - "Waiting for Payment Confirmation" heading
   - "We are still processing your payment. This may take a moment." message
   - "Refresh Status" link → re-fetches page (self-link)
   - "Continue Shopping" link → `/`
   - Edge case: only seen if the callback hasn't completed yet (race condition)

3. **Success view** (existing, for `confirmed`/`completed`):
   - `<CheckCircleIcon>` + "Order Confirmed!" — unchanged
   - Items, total, shipping address — unchanged
   - `<CartClearOnOrderReturn>` rendered — unchanged

**Design decisions:**
- DB status is source of truth; `?status=failed` query param is fallback for DB catch-up latency (client-suppliable, so never trusted alone)
- `searchParams` added to page Props following existing app pattern (`Promise<{ status?: string }>` — see `consult-vet/confirmation`)
- Failure view is intentionally minimal — no items/total/shipping shown because the order didn't happen from the customer's perspective
- Retry goes to `/cart` (not `/checkout`) since the cart was never cleared and items are still there
- `pending_payment` state is a defensive edge case — should not normally be seen (callback processes before redirect)

### Files changed
| File | Change |
|------|--------|
| `app/(root)/orders/[id]/confirmation/page.tsx` | Added `searchParams` prop, branched on `order.status`, built failure + pending views, gated `<CartClearOnOrderReturn>` to success only |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 37 problems (3 errors, 34 warnings), all pre-existing, no new issues from confirmation page

## Reusable Confirmation Dialog + Logout Confirmation — Complete ✅ (2026-07-19)

### What was built

**Generalized `ConfirmDialog`** (`components/admin/confirm-delete-dialog.tsx`):
- Extended from delete-specific `ConfirmDialog` to a fully reusable confirmation dialog
- New props: `title`, `description`, `confirmLabel`, `confirmVariant` (`"destructive" | "default"`), `open` (controlled), `onOpenChange` (controlled)
- All props have sensible defaults matching the original delete behavior — backward-compatible
- `ConfirmDeleteDialog` re-exported as thin wrapper (passes `itemLabel` through) — all 20+ existing usages unchanged

**Logout confirmation — Admin sidebar** (`components/admin/layout/nav-user.tsx`):
- `DropdownMenuItem onSelect` sets `logoutOpen` state (closes dropdown, opens dialog)
- `<ConfirmDialog>` rendered outside dropdown, controlled via `open`/`onOpenChange`
- Title: "Log out", description: "Are you sure you want to log out?", confirmLabel: "Log out"

**Logout confirmation — User header** (`components/root/layout/header.tsx`):
- Same pattern: `DropdownMenuItem onSelect` → controlled dialog
- `<ConfirmDialog>` rendered outside `DropdownMenu` inside the existing `<>` fragment

### Files changed
| File | Change |
|------|--------|
| `components/admin/confirm-delete-dialog.tsx` | Generalized to `ConfirmDialog` with customizable title/description/confirmLabel/variant/controlled mode; `ConfirmDeleteDialog` preserved as wrapper |
| `components/admin/layout/nav-user.tsx` | Added logout confirmation dialog |
| `components/root/layout/header.tsx` | Added logout confirmation dialog |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 36 problems (3 errors, 33 warnings), same baseline, no new issues

## Guest Cart Bug Fix — Complete ✅ (2026-07-19)

### Root cause
`resolveIdentity()` (`db/query/cart.ts:45`) called `getGuestSessionId()` which only **reads** the cookie. For a brand-new guest with no cookie:
1. `getGuestSessionId()` → returns `null`
2. `resolveIdentity()` → returns `{ userId: null, guestSessionId: null }`
3. `addToCart()` → `!identity.userId && !identity.guestSessionId` → true → returns `{ success: false, message: "Unable to identify cart owner" }`
4. Client catches → `toast.error("Could not add to cart")`

`ensureGuestSessionId()` existed in `lib/cart-cookie.ts` (read-or-create) but was **never called from anywhere** in the codebase — built in Stage 1 and forgotten.

### Fix
**One-line change** in `db/query/cart.ts`: swapped `getGuestSessionId` → `ensureGuestSessionId` import and call. This fixes **every** cart operation for guests (`addToCart`, `getCart`, `updateCartItemQuantity`, `removeCartItem`, `clearCart`) because they all call `resolveIdentity()`.

**Error message improvement** in `product-detail-client.tsx:89`: changed catch block to surface the actual server-side error message instead of swallowing it into a generic "Could not add to cart".

### Files changed
| File | Change |
|------|--------|
| `db/query/cart.ts` | Import + call changed from `getGuestSessionId` to `ensureGuestSessionId` (lines 6, 45) |
| `components/root/product-detail-client.tsx` | Catch block now binds error and surfaces `err.message` (line 88-89) |

### Manual verification (fresh incognito)
1. ✅ "Add to cart" succeeded as guest (no auth, no cookies)
2. ✅ `wch_guest_cart` cookie set (UUID, httpOnly, 90-day expiry)
3. ✅ Cart icon updated to "1 Cart"
4. ✅ Item persists after full page reload
5. ✅ Cart drawer shows the correct item

### Also fixed (by the same one-line change)
- `getCart()` no longer returns empty cart for brand-new guests
- Cart icon in header now shows real count for guests on first visit

## Guest Checkout Bug Fix — Complete ✅ (2026-07-19)

### Bug location
**Page-level redirect** in `app/(root)/checkout/page.tsx:33-37`:
```tsx
const session = await auth.api.getSession({ headers: await headers() })
if (!session?.user) {
  redirect("/login?redirect=/checkout")
}
```

This was the **only** guest-blocking logic in the entire checkout path:
- **No middleware.ts** exists in the project
- Cart page (`/cart`) has a plain `<Link href="/checkout">` — no guest blocking
- `placeOrder` server action already supports guests (userId for users, guestName/guestEmail/guestPhone for guests)

### Secondary issue
`CheckoutForm` and `BuyNowCheckoutForm` called `placeOrder` without passing `guestName`/`guestEmail`/`guestPhone`. The `placeOrderSchema` superRefine requires either `userId` OR all three guest fields — so even after removing the redirect, guest orders would fail validation with "Either a logged-in user or complete guest details are required".

### Fix (3 files)
1. **`app/(root)/checkout/page.tsx`** — Removed auth redirect, unused `redirect`/`headers`/`auth` imports
2. **`components/root/checkout-form.tsx`** — Added `useSession` import, derives `guestName`/`guestEmail`/`guestPhone` from address form values when user is not authenticated, passes them to `placeOrder`
3. **`components/root/buy-now-checkout-form.tsx`** — Same guest field passthrough for Buy Now path

### Manual verification (fresh incognito)
1. ✅ Navigated to `/checkout` — no redirect to `/login`
2. ✅ Checkout form rendered with all fields (name, phone, email, address, payment mode)
3. ✅ Filled guest details, selected "Pay on Delivery" (COD)
4. ✅ Clicked "Place Order" — order placed successfully
5. ✅ Redirected to `/orders/[id]/confirmation` with "Order Confirmed!" message
6. ✅ Cart cleared after order
7. ✅ DB record confirmed: `guest_name=Test Guest`, `guest_email=guest@example.com`, `payment_mode=pay_on_delivery`, `status=confirmed`

### Files changed
| File | Change |
|------|--------|
| `app/(root)/checkout/page.tsx` | Removed auth redirect + unused imports |
| `components/root/checkout-form.tsx` | Added `useSession`, passes guest fields to `placeOrder` |
| `components/root/buy-now-checkout-form.tsx` | Added `useSession`, passes guest fields to `placeOrder` |

## Saved Addresses (Stage 5) — Complete ✅ (2026-07-19)

### What was built
- **Country config + Zod schema generator** (`lib/addresses/field-sets.ts`) — `ADDRESS_FIELD_SETS` keyed by country code (NP), field definitions with name/label/type/required, `getActiveFieldSet()` reads `STORE_COUNTRY` env, `generateAddressSchema()` builds dynamic Zod schema from field set.
- **Dynamic address form** (`components/shared/address-form.tsx`) — `useDynamicAddressForm()` hook + `<DynamicAddressForm>` component driven by field-set config. Extends base schema with `label` field. `extractAddressFields()` separates label from validated fields.
- **Address table** (`db/schema/address-schema.ts`) — `address` table: `id` (text PK), `userId` (FK → user, cascade), `label` (nullable), `fields` (jsonb, stores field values), `isDefault` (boolean), timestamps. Indexed on userId.
- **Schema barrel** (`db/schema/index.ts`) — Added address-schema export.
- **DB migration** — Applied via `drizzle-kit push` (new table, no column conflicts).
- **Address CRUD actions** (`actions/addresses.ts`) — `getAddresses()`, `createAddress()`, `updateAddress()`, `deleteAddress()`, `setDefaultAddress()`. All session-gated via `auth.api.getSession()`. Validates via generated Zod schema. Default management: clears other defaults before setting new one. `revalidatePath("/user/account")` on mutations. Uses `db.select().from()` query builder (not `db.query.*` relational API which requires schema registration on the db instance).
- **Validation update** (`validation/orders.ts`) — `orderAddressSchema` now generated from `generateAddressSchema(getActiveFieldSet())` instead of hardcoded. `validation/index.ts` re-exports address-related types and generators.
- **`.env`** — Added `STORE_COUNTRY=NP`.
- **Address string builder** (`actions/orders.ts:153-164`) — Updated to include `district` field in the newline-joined shipping address string.
- **Account page** (`app/user/account/page.tsx` + `components/user/addresses-section.tsx`) — Bare-bones `/user/account` page hosting `<AddressesSection>`. Card-based address list with label, formatted fields, default badge. Add/Edit form with `<DynamicAddressForm>`. Set-default, edit, delete actions. `<ConfirmDialog>` for delete confirmation. Empty state with icon. Loading skeleton.
- **Checkout integration** (`components/shared/address-picker.tsx`) — `<AddressPicker>` component: fetches saved addresses for logged-in users, radio-group picker with "Use a new address" option, auto-selects default address on mount, populates form via `form.setValue()`. Shows "Save this address" `<Switch>` toggle.
- **Checkout forms updated** (`checkout-form.tsx`, `buy-now-checkout-form.tsx`) — Both import `<AddressPicker>` + `createAddress`. After order success, if save toggle checked and user logged in, calls `createAddress()` to persist the entered address.
- **ConfirmDialog updated** (`components/admin/confirm-delete-dialog.tsx`) — `children` prop made optional for controlled-dialog mode (no trigger element needed when `open` is externally controlled).

### Files created
| File | Purpose |
|------|---------|
| `lib/addresses/field-sets.ts` | Country config, field definitions, Zod schema generator |
| `components/shared/address-form.tsx` | Dynamic form component driven by field-set config |
| `components/shared/address-picker.tsx` | Saved-address picker + "new address" radio for checkout |
| `db/schema/address-schema.ts` | `address` table + relations |
| `actions/addresses.ts` | CRUD: get, create, update, delete, setDefault |
| `components/user/addresses-section.tsx` | Account page addresses management UI |
| `app/user/account/page.tsx` | Bare-bones account page with addresses section |

### Files changed
| File | Change |
|------|--------|
| `db/schema/index.ts` | Added address-schema export |
| `validation/orders.ts` | `orderAddressSchema` generated from field-set config |
| `validation/index.ts` | Added address-related type + generator exports |
| `actions/orders.ts` | Address string builder includes `district` field |
| `.env` | Added `STORE_COUNTRY=NP` |
| `components/admin/confirm-delete-dialog.tsx` | `children` prop optional for controlled mode |
| `components/root/checkout-form.tsx` | Added `<AddressPicker>` + save toggle + `createAddress` |
| `components/root/buy-now-checkout-form.tsx` | Added `<AddressPicker>` + save toggle + `createAddress` |

### Key design decisions
- **`fields` is jsonb** — flexible schema per country without DB migrations when field sets change. The Zod schema validates at the action level.
- **No FK to address from order** — `order.shippingAddress` stays a text snapshot (existing convention); address table is for reuse, not order audit trail.
- **`db.select().from()` over `db.query.*`** — the `db` instance is created without schema reference in `db/index.ts`, so the relational query API doesn't know about the address table. Query builder works without registration.
- **Reverse relation omitted** — `userRelations` in `auth-schema.ts` doesn't reference `address` to avoid circular imports. `getAddresses()` queries directly by `userId`.
- **Checkout picker auto-selects default** — logged-in users with a default address see their form pre-filled on mount.

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors in new/changed files (pre-existing baseline unchanged)
- DB migration applied via `drizzle-kit push`

## Order Tracking — Complete ✅ (2026-07-19)

### What was built
- **Query** (`db/query/orders.ts`) — `findOrderByNumberAndEmail(orderNumber, email)`: `leftJoin(user)` + `or(eq(order.guestEmail), eq(user.email))` to support both guest and authenticated orders. Returns `OrderWithItems | null`. No caching.
- **Validation** (`validation/orders.ts`) — `findOrderTrackSchema`: email (`.toLowerCase().trim()`, validated email) + orderNumber (`.trim()`, min 1). Exported from `validation/index.ts`.
- **Action** (`actions/orders.ts`) — `findOrderByNumberAndEmailAction(email, orderNumber)`: mirrors `findBookingByConfirmation` pattern. Dual `checkRateLimitDb` keys (`orders/track:email:` + `orders/track:ip:`), 5 attempts/60s. Generic non-leaking failure ("No order found matching those details.") for both wrong number and wrong email. Returns `{ success, orderNumber }` on match.
- **Shared detail view** (`components/root/order-detail-view.tsx`) — `<OrderDetailView>`: customer-safe `ORDER_STATUS_LABELS` (pending_payment→"Awaiting Payment", confirmed→"Order Confirmed", cancelled→"Cancelled", completed→"Completed"), `ORDER_REFUND_LABELS` (pending_manual/processed/failed translated to safe sentences). Renders items (snapshot productName/variantName/unitPrice/totalPrice), total, shipping address (snapshot whitespace-pre-line), payment mode label. No cart-clear side effect.
- **Public lookup form** (`components/root/order-track-form.tsx`) — Client component: Order Number + Email input, calls `findOrderByNumberAndEmailAction`, on success redirects to `/track-delivery/[orderNumber]?email=...`. Rate limit → long toast; generic failure → standard toast.
- **`/track-delivery` page** (`app/(root)/track-delivery/page.tsx`) — Public lookup page with truck icon header. If authed, shows "View my orders" link to `/user/orders`. Matches existing header truck-icon href (`constants/index.ts:87`).
- **`/track-delivery/[orderNumber]` page** (`app/(root)/track-delivery/[orderNumber]/page.tsx`) — Server-gated detail page. Reads `?email=` search param. Re-runs `findOrderByNumberAndEmail` server-side (rate-limited). Null → generic failure. Found → `<OrderDetailView>`. URL alone without correct email is not sufficient.
- **My Orders fixes** (`app/user/orders/page.tsx`) — Fixed `statusStyles` map (removed non-existent `shipped`/`delivered`, added `pending_payment`/`confirmed`/`cancelled`/`completed`). Fixed redirect mismatch (`/user/dashboard/orders`→`/user/orders`). `OrderCard` now shows `orderNumber` (not `id.slice(0,8)`) and uses `STATUS_LABELS` map for customer-safe badge text.
- **Confirmation page tweak** (`app/(root)/orders/[id]/confirmation/page.tsx`) — Header copy is now status-aware: confirmed→"Order Confirmed!", completed→"Order Completed", fallback→"Order Details". Removed celebratory "Thank you for your order" for historical views. Reused as single detail surface for both post-checkout and My Orders.

### Files created
| File | Purpose |
|------|---------|
| `components/root/order-detail-view.tsx` | Shared order detail renderer (customer-safe labels, snapshots) |
| `components/root/order-track-form.tsx` | Client lookup form (order number + email) |
| `app/(root)/track-delivery/page.tsx` | Public lookup page |
| `app/(root)/track-delivery/[orderNumber]/page.tsx` | Gated detail page (email re-validated server-side) |

### Files changed
| File | Change |
|------|--------|
| `db/query/orders.ts` | Added `findOrderByNumberAndEmail` + `user` import |
| `validation/orders.ts` | Added `findOrderTrackSchema` |
| `validation/index.ts` | Exported `findOrderTrackSchema` |
| `actions/orders.ts` | Added `findOrderByNumberAndEmailAction` + new imports |
| `app/user/orders/page.tsx` | Fixed status map, redirect mismatch, OrderCard display |
| `app/(root)/orders/[id]/confirmation/page.tsx` | Status-aware header copy |

### Key design decisions
- **Route at `/track-delivery`** — matches existing header `actionLinks` href; no header constant change needed.
- **Redirect + email re-validation** — mirrors booking system's token-redirect + manage-page re-fetch pattern. URL alone without correct email shows generic failure.
- **`"Completed"` not `"Delivered"`** — no shipment-tracking granularity exists; "Completed" is honest.
- **Reuse `/orders/[id]/confirmation`** — single detail surface for both post-checkout success and My Orders; no second detail route.
- **Dual rate-limit keys** — `orders/track:email:` + `orders/track:ip:`, 5/60s, DB-backed via existing `rateLimitEntry` table.
- **Generic non-leaking failure** — identical message for wrong number and wrong email.

### Verification
- `npx tsc --noEmit` — 1 pre-existing error (stale `.next/types/validator.ts` referencing missing `app/user/dashboard/page.js`)
- `npm run lint` — 0 new errors in new/changed files (3 pre-existing errors + 33 pre-existing warnings unchanged)

## Admin Order Dashboard — Stage 1 + 2 Complete ✅ (2026-07-19)

### What was built

**Stage 1 — List view, detail modal, filters:**
- **`db/query/orders.ts`** — `AdminOrderRow`, `AdminOrderItem`, `AdminOrderDetail` types; `getOrdersForAdmin({ status, paymentMode, dateFrom, dateTo, search, page, pageSize })` — AND-combined SQL `WHERE` filters, `count(distinct id)` for pagination, `desc(order.createdAt)` sort, `isStuckPending` computed server-side (avoids React Compiler `Date.now()` impurity). `getOrderDetailForAdmin(orderId)` — order + user left join + snapshot items. Both return maps include tracking fields (`trackingNumber`, `carrierName`, `shippedAt`).
- **`lib/orders/format.ts`** — `formatOrderPaymentMode()` mirroring `lib/bookings/format.ts`.
- **`components/admin/orders/orders-workspace.tsx`** — `"use client"` workspace: URL-driven filter bar (status, payment mode, date range + Today preset, search box, clear), raw `<table>` with columns (Order #, Date, Customer, Items, Total, Status, Payment, Actions), status/refund badge maps, `pendingManualCount` destructive banner + `stuckPendingCount` muted banner, `<Dialog>` detail modal (items snapshot, address, customer, payment, refund).
- **`app/admin/orders/page.tsx`** — Server Component mirroring bookings layout: `Suspense`, `searchParams` parsing, `getOrdersForAdmin` fetch.
- **`constants/index.ts`** — "Orders" nav item added to booking group with `ShoppingCartIcon`.

**Stage 2 — Status transitions (Ship / Complete / Cancel):**
- **Schema migrated** (`order.status` extended with `"shipped"`; 3 new nullable columns: `tracking_number text`, `carrier_name text`, `shipped_at timestamp`) via `psql -f` after `db:generate` hit TTY issue. Verified in DB.
- **Type unions updated** — `OrderWithItems.status`, `AdminOrderRow.status` include `"shipped"`; tracking fields added to both types + both query return maps.
- **Customer-facing stepper updated** (`components/root/order-detail-view.tsx`) — 4-stage `STATUS_STAGES` (Placed → Confirmed → Shipped → Completed), `statusStageIndex` updated, `TruckIcon` import, tracking info block renders when `trackingNumber`/`carrierName` present.
- **Server actions added** (`actions/orders.ts`):
  - `requireAdmin()` — local helper (mirrors bookings).
  - `performOrderCancellation(orderId)` — stock release + status update inside `db.transaction` (guard via `eq(order.status, detail.status)`), best-effort refund outside txn → `pending_manual` on failure. Distinct messages for manual fallback vs no-refund (pay_on_delivery).
  - `cancelOrder(orderId)` — wrapper: `requireAdmin()` → Zod → `performOrderCancellation`.
  - `markOrderShipped(orderId, { trackingNumber?, carrierName? })` — guard: `status !== "confirmed"` → reject; update to `shipped` + tracking fields + `shippedAt=now()`.
  - `markOrderCompleted(orderId)` — guard: `status !== "confirmed" && status !== "shipped"` → reject; update to `completed`.
  - `getOrderDetailForAdminAction(orderId)` — admin-guarded server action (fixes `pg`/`dns` client import error).
- **Admin workspace fully wired** (`components/admin/orders/orders-workspace.tsx`):
  - Action buttons in detail modal footer: Cancel (pending_payment/confirmed), Mark Shipped (confirmed), Mark Completed (confirmed/shipped), Close.
  - Cancel Confirmation Dialog — conditional copy for upfront (refund note) vs pay-on-delivery (no refund).
  - Ship Dialog — optional carrier + tracking number inputs, calls `markOrderShipped`.
  - Cancel/Ship/Complete handlers with `sonner` toast notifications + `router.refresh()`.
  - Imports: `cancelOrder`, `markOrderShipped`, `markOrderCompleted` from `@/actions/orders`, `toast` from `sonner`.

### Files created
| File | Purpose |
|------|---------|
| `components/admin/orders/orders-workspace.tsx` | Admin orders workspace with filters, table, detail modal, action buttons, cancel/ship dialogs |
| `app/admin/orders/page.tsx` | Server Component admin page |
| `lib/orders/format.ts` | `formatOrderPaymentMode()` |

### Files changed
| File | Change |
|------|--------|
| `db/schema/cart-order-schema.ts` | Extended `order.status` with `"shipped"`, added `trackingNumber`, `carrierName`, `shippedAt` columns |
| `db/query/orders.ts` | Added `AdminOrderRow`, `AdminOrderItem`, `AdminOrderDetail` types, `getOrdersForAdmin()`, `getOrderDetailForAdmin()`, `isStuckPending`, tracking fields in return maps |
| `actions/orders.ts` | Added `requireAdmin()`, `performOrderCancellation`, `cancelOrder`, `markOrderShipped`, `markOrderCompleted`, `getOrderDetailForAdminAction` |
| `components/root/order-detail-view.tsx` | 4-stage stepper (Placed→Confirmed→Shipped→Completed), tracking info block, `TruckIcon` |
| `constants/index.ts` | Added "Orders" nav item with `ShoppingCartIcon` |

### Business rules
- **Cancel blocked once shipped.** Cancellable = `pending_payment`, `confirmed` only.
- **Completed reachable from both `confirmed` AND `shipped`.** Covers COD/pickup orders that skip shipping.
- **Tracking fields optional** — carrier/tracking number may not exist for all delivery methods.

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors/warnings from changed files

## Admin Order Dashboard — Stage 3: Customer Notification Emails Complete ✅ (2026-07-20)

### What was built
- **`sendOrderStatusEmail(order, type)`** — Shared helper in `actions/orders.ts`, colocated with existing `sendOrderConfirmationEmail`. Branches on `type` (`cancelled`/`shipped`/`completed`) for subject and plain-text body. Uses `sendEmail()` from `@/lib/email` (nodemailer). Recipient resolved via `guestEmail ?? user.email(userId)` — identical to existing confirmation email pattern.
- **`cancelled` email** — Subject: "WhiskerCare Order Cancelled — {orderNumber}". Body: greeting (guestName or "Hi there"), cancellation confirmation, order number, payment mode. Refund paragraph appended conditionally using `ORDER_REFUND_LABELS` wording from `order-detail-view.tsx`: `pending_manual` → "A refund is being processed…", `processed` → "Your refund has been processed.", `failed` → "We were unable to process your refund automatically…". Raw enum never exposed.
- **`shipped` email** — Subject: "WhiskerCare Order Shipped — {orderNumber}". Body: greeting, shipped confirmation, order number. Carrier/tracking block included **only when at least one is present** — no empty placeholders. Respects empty-field convention from admin dialog fix.
- **`completed` email** — Subject: "WhiskerCare Order Completed — {orderNumber}". Body: greeting, completion confirmation with thanks, order number. Simple, light.
- **All three emails** include tracking link: `View order details: {appUrl}/track-delivery/{orderNumber}`.
- **Wired into three actions** (`cancelOrder`, `markOrderShipped`, `markOrderCompleted`): email called only after the underlying DB status change succeeds. Wrapped in `try/catch` with `console.error([order-email] …)` logging. Never rethrows — email failure never blocks or reverses the action.
- **`cancelOrder`** re-fetches order via `getOrderById` after `performOrderCancellation` to get final `refundStatus` before sending.
- **`markOrderShipped`/`markOrderCompleted`** re-fetch order via `getOrderById` after `db.update` to get updated tracking fields before sending.

### Edge-case coverage
| # | Edge case | How satisfied |
|---|-----------|---------------|
| 1 | Email failure never blocks/reverses action | `try/catch` around `sendOrderStatusEmail`; failure only logs via `console.error` |
| 2 | No email on rejected/invalid action | Stage 2 guards `return {success:false}` before the DB write; email call site (post-success only) is unreachable |
| 3 | Guest vs account recipient | `guestEmail ?? user.email(userId)` — identical to `sendOrderConfirmationEmail` |
| 4 | Conditional tracking in shipped email | Carrier/tracking section omitted entirely when both null |
| 5 | Customer-safe refund language | `ORDER_REFUND_LABELS` wording reused verbatim; raw enum never shown |
| 6 | No email on rejected cancellation | Covered by #2 — completed/shipped/cancelled status is blocked server-side |

### Files changed
| File | Change |
|------|--------|
| `actions/orders.ts` | Added `sendOrderStatusEmail` helper; added `OrderWithItems` import; wired email calls into `cancelOrder`, `markOrderShipped`, `markOrderCompleted` |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors in changed file

## Admin Order Dashboard — Stage 4: Internal Admin Notes Complete ✅ (2026-07-20)

### What was built
- **Schema** — `order_note` table in `db/schema/cart-order-schema.ts` (`id text PK`, `orderId` FK→`order.id` cascade, `authorId` FK→`user.id` set null, `authorNameSnapshot`, `note text notNull`, `defaultNow() createdAt`). Index on `orderId`. Relations: `orderNoteRelations` + `order.notes: many(orderNote)`.
- **Query** — `OrderNote` type + `getOrderNotes(orderId)` in `db/query/orders.ts` (newest first via `desc(orderNote.createdAt)`). `AdminOrderDetail` extended with `internalNotes: OrderNote[]`. `getOrderDetailForAdmin` populates via `getOrderNotes`.
- **Validation** — `addOrderNoteSchema` in `validation/orders.ts` (`orderId` + `note .trim().min(1).max(2000)`). Exported from `validation/index.ts`.
- **Server action** — `addOrderNote(orderId, rawNote)` in `actions/orders.ts`. Admin-guarded via `session.user.role`. Zod-validated. Captures `authorId` + `authorNameSnapshot` at insert time (snapshot preserved even if author deleted). Returns `{ success, message }`. `revalidatePath`.
- **Admin workspace UI** (`components/admin/orders/orders-workspace.tsx`):
  - Import `addOrderNote`. State: `noteText`, `isAddingNote`.
  - `handleAddNote` — calls `addOrderNote`, shows toast, clears input, re-fetches detail via `getOrderDetailForAdminAction` to update list instantly.
  - "Internal Notes — not visible to customer" section inside detail dialog: dashed-border `bg-muted/30` container, chronological notes list (note text + author name + timestamp), empty state, textarea with 2000-char counter + Add Note button.
  - Notes section placed after customer data (address, customer notes) and before the action footer.

### Edge-case coverage
| # | Edge case | How satisfied |
|---|-----------|---------------|
| 1 | Notes only visible in admin | Detail dialog is admin-only; `/track-delivery/[orderNumber]` and `/user/orders` use separate queries that don't touch `order_note` |
| 2 | Empty note blocked | `addOrderNoteSchema` `.trim().min(1)` + button disabled when `!noteText.trim()` |
| 3 | Author deleted | `ON DELETE SET NULL` on `authorId` FK; `authorNameSnapshot` preserves name at creation time |
| 4 | Instant UI update | `handleAddNote` re-fetches detail via `getOrderDetailForAdminAction` after success |
| 5 | Notes on all statuses | Notes are appendable on any order (no status guard) — admin can document cancelled/completed orders too |

### Files created
| File | Purpose |
|------|---------|
| `drizzle/0031_order_notes.sql` | Migration SQL for `order_note` table |

### Files changed
| File | Change |
|------|--------|
| `db/schema/cart-order-schema.ts` | Added `orderNote` table + `orderNoteRelations` + `order.notes: many` relation |
| `db/query/orders.ts` | Added `OrderNote` type, `getOrderNotes()`, `AdminOrderDetail.internalNotes`, populated by `getOrderDetailForAdmin` |
| `validation/orders.ts` | Added `addOrderNoteSchema` |
| `validation/index.ts` | Exported `addOrderNoteSchema` |
| `actions/orders.ts` | Added `addOrderNote` action |
| `components/admin/orders/orders-workspace.tsx` | Internal Notes UI: textarea, add button, notes list, empty state |
| `drizzle/meta/_journal.json` | Added idx 31 entry for `0031_order_notes` |

### Verification
- `psql` — table created with correct schema, FKs, and index
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors in changed files

## Admin Order Dashboard — Stage 5: Basic Reporting Complete ✅ (2026-07-20)

### What was built
- **Query layer** (`db/query/orders-report.ts`) — 4 SQL aggregation queries mirroring booking `reports.ts` pattern (`db.execute(sql\`...\`)`, `count(*) FILTER`, `COALESCE(SUM(...),0)`, inclusive `created_at` boundaries):
  - `getOrderReportSummary({from,to})` → `{totalOrders, completedOrders, cancelledOrders, totalRevenue, cancellationRate}`. Uses CTE `order_revenue` keyed by `order_id` (avoids double-count when joining items). Revenue = `SUM(unit_price * quantity)` per order, gated to `status IN ('confirmed','shipped','completed')`. `cancellationRate` guards against divide-by-zero.
  - `getOrdersByStatus({from,to})` → `{status, count}[]`.
  - `getTopProducts({from,to}, limit=20)` → `{productId, productName, unitsSold, revenue}[]`. Joins `order_item` ↔ `order`, groups by product, ordered by revenue desc. Only counted orders (confirmed/shipped/completed).
  - `getOrdersByPaymentMode({from,to})` → `{paymentMode, count, revenue}[]`. Same `order_revenue` CTE as summary; `upfront` ≈ eSewa, `pay_on_delivery` ≈ COD.
- **Page** (`app/admin/orders/reports/page.tsx`) — Server Component. Same `computeRange` logic as booking reports (inclusive both ends, `this_month` = 1st-of-month 00:00 → now 23:59:59). `Promise.all` of 4 queries. `searchParams.range` preset driven, default `30d`. `<Suspense>` wrapper.
- **Workspace UI** (`components/admin/orders/orders-reports-workspace.tsx`) — Mirrors booking `reports-workspace.tsx` exactly:
  - `<Select>` preset switcher in `useTransition` → `router.push('/admin/orders/reports?range=...')`.
  - 5 StatCards: Total Orders, Completed, Cancelled, Revenue (`formatCurrency(_, "INR")`), Cancellation Rate.
  - Revenue note: "Revenue counts confirmed, shipped, and completed orders only. Based on each order's snapshotted item prices — historically accurate even if product prices changed later." (No price-drift caveat — snapshots are correct, unlike bookings.)
  - **Orders by Status** table: fixed `STATUS_ORDER` of all 5 statuses, missing statuses filled with 0 (stable display even when a status has zero rows in range). `capitalize` + `_`→space.
  - **Top Products** table: Product | Units Sold | Revenue, empty state, sorted by revenue desc (query does this).
  - **Orders by Payment Mode** table: Mode | Orders | Revenue. Maps `upfront`→"Upfront (eSewa)", `pay_on_delivery`→"Pay on Delivery (COD)".
  - Local `StatCard` helper (small, self-contained; matches booking `StatCard` visually).
- **Admin nav** (`constants/index.ts`) — "Reports" entry added to existing `orders` group with `BarChart3Icon`, pointing to `/admin/orders/reports`. Booking's "Reports" stays under `booking` group. Separate standalone pages (matches existing nav organization — domain-based grouping, not function-based).
- **No migrations** — all queries read existing tables/columns.

### Deviation from task spec
- **`totalRevenue` returned as `number`**, not `string`. The task spec suggested string "matching the numeric-as-string convention" but the actual established codebase (`db/query/reports.ts` booking report) returns `Number(row.totalRevenue)` and feeds `formatCurrency(number)`. Following the real convention keeps both report surfaces consistent. The `numeric-as-string` convention applies to the DB layer only (Drizzle `numeric` → string on wire); application code unwraps to `number` at query boundary. This is the correct pattern.
- **No price-drift caveat** on the revenue note (snapshots correct from day one — unlike bookings).

### Files created
| File | Purpose |
|------|---------|
| `db/query/orders-report.ts` | 4 SQL aggregation queries: summary, by-status, top-products, by-payment-mode |
| `app/admin/orders/reports/page.tsx` | Server Component page with preset/range logic + `Promise.all` |
| `components/admin/orders/orders-reports-workspace.tsx` | Client workspace: stat cards, 3 breakdown tables, preset switcher |

### Files changed
| File | Change |
|------|--------|
| `constants/index.ts` | Added "Reports" nav entry (`BarChart3Icon`) to `orders` group |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors in changed files

## Admin-Managed Shipping Zones — Complete ✅ (2026-07-21)

### What was built
- **Schema** (`db/schema/shipping-zone-schema.ts`) — `shipping_zone` (id, name, districts text[], rate numeric(10,2), isActive, timestamps) with GIN index on districts for array containment lookups. `shipping_settings` singleton (id, defaultRate numeric(10,2), isActive, timestamps) with partial unique index on `is_active = true`.
- **`order.shippingCost`** column added: `numeric(10,2).notNull()` — NO Drizzle `.default(0)` (forces `placeOrder` to always compute explicitly). Migration backfills 0 for historical rows. TypeScript type enforced via `OrderWithItems` and `AdminOrderRow` types.
- **Query layer** (`db/query/shipping-zones.ts`): `getShippingCostForDistrict(district)` uses GIN `@>` operator, falls back to `shipping_settings.defaultRate`. `getOrCreateShippingSettings()` auto-creates if missing. `getShippingZonesForAdmin()` accepts `{ page, pageSize }`, returns paginated `{ zones, total, totalPages, page, pageSize }`.
- **`placeOrder` modification** (`actions/orders.ts`): After subtotal, calls `getShippingCostForDistrict(district)`. Sets `shippingCost` and `totalAmount = subtotal + shippingCost`. Passes `totalAmount` (not `subtotal`) to eSewa gateway.
- **Live shipping preview** on checkout: Both `checkout-form.tsx` and `buy-now-checkout-form.tsx` watch district field, debounced 400ms fetch to `getShippingRate` server action, displays rate/total.
- **Admin shipping page** (`app/admin/shipping/page.tsx`): Server Component with server-side pagination matching bookings pattern. Table layout with zone name, districts, rate, status toggle, edit/delete actions. Uses `<Pagination>` component and `<ConfirmDeleteDialog>`.
- **District list**: 77 Nepal districts in `lib/shipping/districts.ts` — single source of truth, alphabetically sorted. Exports `NEPAL_DISTRICT_SET` for validation.
- **GIN index** on `shipping_zone.districts` for efficient array containment lookups.

### Files created
| File | Purpose |
|------|---------|
| `db/schema/shipping-zone-schema.ts` | `shipping_zone` + `shipping_settings` tables |
| `db/query/shipping-zones.ts` | Shipping cost lookup, settings, admin query (paginated) |
| `lib/shipping/districts.ts` | 77 Nepal districts — single source of truth |
| `app/admin/shipping/page.tsx` | Server Component admin page with pagination |
| `components/admin/shipping/shipping-workspace.tsx` | Admin table with Pagination, ConfirmDeleteDialog, router.refresh() |

### Files changed
| File | Change |
|------|--------|
| `db/schema/cart-order-schema.ts` | Added `shippingCost` to `order` table |
| `db/schema/index.ts` | Added shipping-zone-schema export |
| `actions/shipping.ts` | Public `getShippingRate`, admin CRUD, `getShippingZones` (extracts `.zones` from paginated result) |
| `actions/orders.ts` | `placeOrder` computes shipping via `getShippingCostForDistrict`, sets `shippingCost` + `totalAmount` |
| `components/root/checkout-form.tsx` | Live shipping preview (debounced 400ms), hooks above early returns |
| `components/root/buy-now-checkout-form.tsx` | Same live preview pattern |
| `components/root/order-detail-view.tsx` | Displays stored `shippingCost` |
| `constants/index.ts` | "Shipping" nav entry in `orders` group with `TruckIcon` |
| `drizzle/0026_shipping_zones.sql` | Migration: tables, `shipping_cost`, GIN index, seed default settings |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors in changed files

## District Select Fix — Complete ✅ (2026-07-21)

### Bug
Free-text District `<Input>` on checkout allowed casing mismatches (e.g., "kathmandu" vs "Kathmandu") causing shipping zone lookup to miss and fall back to default rate.

### Fix
- **`DistrictSelect`** (`components/shared/district-select.tsx`) — Popover + Command combobox sourcing `NEPAL_DISTRICTS` from `lib/shipping/districts.ts`. Client-side filtering only (77 items).
- **Both forms covered**: Checkout inline form (`checkout-address-form.tsx`) and account-page saved-address form (`address-form.tsx` `renderField()` special-cases `def.name === "district"`).
- **Installed shadcn Popover** component via `npx shadcn@4.12.0 add popover`.

### Files created
| File | Purpose |
|------|---------|
| `components/shared/district-select.tsx` | Searchable combobox (Popover + Command) |
| `components/ui/popover.tsx` | shadcn Popover component |

### Files changed
| File | Change |
|------|--------|
| `components/root/checkout-address-form.tsx` | District field uses `<DistrictSelect>` instead of `<Input>` |
| `components/shared/address-form.tsx` | `renderField()` special-cases `def.name === "district"` → `<DistrictSelect>` |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors

## Checkout Hooks Fix — Complete ✅ (2026-07-21)

### Bug
"Rendered fewer hooks than expected" runtime error in `checkout-form.tsx`. `addressForm.watch("district")` and `useEffect` for shipping preview were placed after three early returns (`isLoading`, `items.length === 0`, `redirectData`), causing hooks to be conditionally called.

### Fix
Moved `watchedDistrict` + debounced `useEffect` above all early returns (line 35-50), after other hook calls. Removed duplicate block from old location (line 83-97).

### Files changed
| File | Change |
|------|--------|
| `components/root/checkout-form.tsx` | Moved hooks above early returns, removed duplicate useEffect |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors

## Admin Shipping Page Refactor — Complete ✅ (2026-07-21)

### What changed
Admin shipping page refactored from card layout to table format with server-side pagination matching the admin bookings pattern.

### Files changed
| File | Change |
|------|--------|
| `db/query/shipping-zones.ts` | `getShippingZonesForAdmin` now accepts `{ page, pageSize }`, returns `{ zones, total, totalPages, page, pageSize }` |
| `app/admin/shipping/page.tsx` | Accepts `searchParams`, extracts `page`, passes paginated results to workspace |
| `components/admin/shipping/shipping-workspace.tsx` | Table layout (raw HTML `<table>`), Pagination component, ConfirmDeleteDialog, router.refresh() instead of window.location.reload() |
| `actions/shipping.ts` | Fixed `getShippingZones()` to extract `.zones` from new paginated return shape |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors

## Role-Based Avatar Dropdown — Complete ✅ (2026-07-21)

### What was built
`UserAvatarMenu` in `components/root/layout/header.tsx` now accepts `role` prop and renders role-specific menu items with lucide icons.

- **Admin** (`role === "admin"`): Manage Account (`UserIcon`), Dashboard (`LayoutDashboardIcon`), Orders (`ShoppingCartIcon`), Bookings (`CalendarCheckIcon`), Products (`PackageIcon`), Settings (`SettingsIcon`).
- **User** (default): Manage Account (`UserIcon`), My Orders (`ShoppingCartIcon`), My Wishlist (`HeartIcon`), My Reviews (`StarIcon`).
- Role read from `(session.user as Record<string, unknown>).role` (Better Auth `additionalFields` not in TS types).

### Files changed
| File | Change |
|------|--------|
| `components/root/layout/header.tsx` | `UserAvatarMenu` accepts `role` prop; role-based admin/user menu items with lucide icons; every item has leading `size-4` icon |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors

## Order Confirmation + Tracking — Two-Column Layout Fix ✅ (2026-07-20)

### What was built
- **`OrderDetailView` (`components/root/order-detail-view.tsx`) rewritten** — previously returned a React fragment (`<>…</>`), causing any parent CSS grid to auto-place its ~10 internal elements as individual grid items. Now returns a single root `<div className="flex flex-col gap-8">` containing:
  1. **Header** (full-width, centered): status icon + heading + order number + placed date.
  2. **Two-column grid** (`lg:grid-cols-[1fr_360px]`, `items-start`, collapses to single column below `lg`):
     - **LEFT column** (`space-y-6`): Order Items (line items with product name, variant, qty, price), Shipping Address, Tracking Details (when present), Refund note (when present).
     - **RIGHT sidebar card** (`lg:sticky lg:top-24 h-fit rounded-xl border border-border bg-card p-6 space-y-5`): `<OrderStatusStepper>` → Refresh Status button (when pending) → `<Separator>` → Subtotal/Shipping/Total/Payment summary → `<Separator>` → "What's next?" block (helper text + "Continue Shopping" → `/shop` + "View My Orders" → `/user/orders`).
  - Removed old orphaned `<Separator className="my-8" />` / `my-6` that previously sat between header/items/summary as stray grid items.
  - `OrderStatusStepper` internal `mt-5` removed (now first child of sidebar with `space-y-5`).
  - Sidebar card styling matches checkout Order Summary card (`rounded-xl border border-border bg-card p-6`, `sticky top-24`).
- **Confirmation page (`app/(root)/orders/[id]/confirmation/page.tsx`) simplified** — removed the separate `<aside>` "What's next?" block and its grid wrapper; now renders `<OrderDetailView order={order} />` directly (the sidebar lives inside `OrderDetailView`).
- **Tracking page (`app/(root)/track-delivery/[orderNumber]/page.tsx`) widened** — container changed from `max-w-2xl` → `max-w-7xl` so the new two-column layout has room.
- **Both pages now render identically correct layouts** — `OrderDetailView` is the single shared component, so the layout fix propagates to both routes. The tracking page also gains the "What's next?" sidebar (Continue Shopping + View My Orders) — harmless/helpful and consistent.

### Root cause (of the original bug)
`OrderDetailView` returned a React fragment, which has no DOM node. When the confirmation page wrapped it in a CSS grid (`lg:grid-cols-[1fr_340px]`), the fragment's internal children became individual grid items auto-placed across two columns — producing stray separators, misplaced content, and large blank gaps.

### Files changed
| File | Change |
|------|--------|
| `components/root/order-detail-view.tsx` | Rewritten: single root `<div>`, header full-width, two-column grid (items+address left, stepper+summary+sidebar right). No logic changes. |
| `app/(root)/orders/[id]/confirmation/page.tsx` | Removed grid wrapper + separate `<aside>`; renders `<OrderDetailView />` directly |
| `app/(root)/track-delivery/[orderNumber]/page.tsx` | Widened container `max-w-2xl` → `max-w-7xl` |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors in changed files

## User Account Panel — Stage 1: Profile Page — Complete ✅ (2026-07-21)

### What was built
- **Validation** (`validation/account.ts`) — `profileSchema` (name: required, max 100) and `changePasswordSchema` (currentPassword required, newPassword with same regex rules as signup: 8–128 chars, upper/lower/digit/special, confirmPassword with `.refine` match check). Types exported: `ProfileFormValues`, `ChangePasswordFormValues`.
- **Profile form** (`components/user/profile-form.tsx`) — `"use client"` component using `useSession()` to read current user (name, email). `useForm<ProfileFormValues>` with `zodResolver(profileSchema)`, values initialized from session. Name field editable, email shown as read-only with note about future email changes. Submit calls `authClient.updateUser({ name })` — Better Auth's built-in `/update-user` endpoint. Toast success/error feedback. `isPending` disables button + shows spinner.
- **Change password form** (`components/user/change-password-form.tsx`) — `"use client"` component. `useForm<ChangePasswordFormValues>` with `zodResolver(changePasswordSchema)`. Three fields: current password, new password, confirm new password. Submit calls `authClient.changePassword({ currentPassword, newPassword })` — Better Auth's built-in `/change-password` endpoint which verifies current password via hash comparison server-side. Wrong password returns `"Invalid password"` → caught → specific toast error. Success → form reset + toast.
- **Profile section** (`components/user/profile-section.tsx`) — `"use client"` wrapper rendering both forms in card layout: Profile Information card (`UserIcon`) + Change Password card (`KeyRoundIcon` with `<Separator>`). Card styling: `rounded-xl border border-border bg-card`.
- **Account page** (`app/(root)/user/account/page.tsx`) — Server Component with `searchParams` reading `tab` param (default `"profile"`). Tab navigation bar: `rounded-xl border border-border bg-card p-1` with two `<Link>` tabs — Profile (`UserIcon`) and Addresses (`MapPinIcon`). Active tab: `bg-primary text-primary-foreground`. URL-driven tab switching via `?tab=profile` / `?tab=addresses`. Renders `<ProfileSection />` or `<AddressesSection />`.
- **Re-exports** (`validation/index.ts`) — Added `profileSchema`, `changePasswordSchema`, `ProfileFormValues`, `ChangePasswordFormValues`.

### Key design decisions
- **Direct Better Auth client calls** — `authClient.updateUser()` and `authClient.changePassword()` are built-in endpoints that handle session validation, password hash verification, and length checks server-side. No wrapper server actions needed.
- **Client Zod as UX layer** — Client-side validation catches errors instantly; server does independent validation. No duplication of security logic.
- **Password rules match signup** — Better Auth server only checks length (8–128), but client Zod additionally enforces uppercase/lowercase/digit/special character for consistency with the signup form.
- **Email is read-only** — `changeEmail` is disabled by default. Enabling requires `emailVerification.sendVerificationEmail` callback. Deferred to Stage 4.
- **No phone field** — User table has no `phone` column. Phone is only collected as a one-off in guest checkout/bookings.
- **URL-driven tabs** — `?tab=profile` / `?tab=addresses` — consistent with the app's search-param state pattern, works with server navigation.
- **Auth via proxy** — `proxy.ts` middleware guards `/user/*` routes. No explicit auth check needed in the Server Component page.

### Files created
| File | Purpose |
|------|---------|
| `validation/account.ts` | `profileSchema` + `changePasswordSchema` with types |
| `components/user/profile-form.tsx` | Name editing form via `authClient.updateUser` |
| `components/user/change-password-form.tsx` | Password change form via `authClient.changePassword` |
| `components/user/profile-section.tsx` | Card layout wrapping both forms |

### Files changed
| File | Change |
|------|--------|
| `app/(root)/user/account/page.tsx` | Added tab navigation, read `searchParams.tab`, conditionally render Profile or Addresses |
| `validation/index.ts` | Re-export `profileSchema`, `changePasswordSchema`, types |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors in changed/new files (38 problems total, all pre-existing)

## User Account Panel — Stage 2: Wishlist — Complete ✅ (2026-07-25)

### What was built
- **Multi-variant DB support**: Old unique constraint `(user_id, product_id)` dropped. New partial unique indexes: `WHERE variant_id IS NULL` (one card-wishlisted entry per product) + `WHERE variant_id IS NOT NULL` (one entry per variant). Migration: `migrations/wishlist-multi-variant.sql`.
- **Context state**: Changed from `string[]` to `Record<string, (string | null)[]>` — maps productId to array of wishlisted variant IDs. `isInWishlist(productId, variantId?)` does exact variant match when variantId provided, any-variant match when not. `wishlistCount` sums all variant array lengths for badge count.
- **Action logic**: `toggleWishlistItem` does select → compare variant → delete/update/insert (not blind delete+insert). `removeFromWishlist` accepts optional `variantId` to remove specific variant. `getMyWishlistEntries` returns `Record<string, (string | null)[]>`.
- **Wishlist card**: Displays saved variant's price/name via `savedVariant` from `LEFT JOIN productVariant`. "Add to Cart" uses `effectiveVariantId = savedVariant?.id ?? product.firstVariantId`. Removal is variant-specific via `onRemoved(productId, variantId)`.
- **Pagination**: Server-side, 5 items/page via `?page=N`. `getWishlistProducts` accepts `{ page, pageSize }`, returns `{ items, total, totalPages, page }`. Auto-navigates to previous page when last item on a page is removed.
- **Header sync**: Wishlist card's "Add to Cart" uses `useCart().addItem` (not direct `addToCart` server action) so cart context re-fetches and header badge updates instantly.
- **Badge count fix**: `wishlistCount` sums all variant array lengths (not just unique products).
- **Files**: `actions/wishlist.ts`, `db/query/wishlist.ts`, `db/schema/wishlist-schema.ts`, `components/user/wishlist-page-client.tsx`, `components/user/wishlist-grid.tsx`, `components/user/wishlist-item-card.tsx`, `components/root/wishlist-context.tsx`, `components/root/wishlist-toggle-button.tsx`, `components/root/wishlist-badge-button.tsx`, `app/(root)/user/wishlist/page.tsx`.

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors

## User Account Panel — Stage 3: Reviews & Ratings — Complete ✅ (2026-07-26)

### What was built
- **Schema migration**: `migrations/add-review-userid.sql` — Adds `user_id text` FK to `review` table, unique partial index `(userId, productId) WHERE userId IS NOT NULL`.
- **`db/schema/review-image-schema.ts`**: `reviewImage` table with cascade delete. Migration: `migrations/create-review-image.sql`.
- **Query layer** (`db/query/reviews.ts`): `getReviewSummary(productId)` (count + avg), `getReviewsForProduct(productId)` (joins images), `getReviewsForUser(userId)` (joins images + product), `getUserReviewForProduct(userId, productId)` (includes images), `getUserReviewsForProducts(userId, productIds)` (batch query returns `Record<productId, review|null>` — 2 queries, no N+1).
- **Server actions** (`actions/reviews.ts`): `createReview` (with purchase guard via `hasCompletedOrderForUser`, returns `{ success: true, reviewId }`), `updateReview` (with diff-based image cleanup), `deleteReview` (with file cleanup before cascade). All use `requireUser()` + ownership checks. All use `updateTag(tag)` instead of `revalidateTag(tag, "max")`.
- **Validation** (`validation/review.ts`): `reviewFormSchema` (for client-side `useForm` + `zodResolver`), `createReviewSchema`, `updateReviewSchema`, `deleteReviewSchema`.
- **Review form** (`components/root/review-form.tsx`): Uses `useForm<ReviewFormValues>` + `zodResolver(reviewFormSchema)` + shadcn `<Form>` components. Star picker via `useWatch`. Create + edit + delete modes. Image upload via `ReviewImageUpload`. `onCreated` and `onDeleted` callbacks.
- **Review image upload** (`components/shared/review-image-upload.tsx`): Multi-image (max 5), instant upload on file select, remove with disk cleanup. `public/upload/reviews/` subfolder.
- **Product page wiring**: Real reviews fetched server-side, `canReview` computed from `hasCompletedOrderForUser`, form renders only when `canReview || userReview`.
- **Optimistic instant display**: `handleRefresh` is a no-op. Server actions use `updateTag(tag)`. `createReview` returns real `reviewId`. Client uses real DB ID (not `crypto.randomUUID()`). Dedup key is `id`-based.
- **Review form delete button**: Delete with `ConfirmDialog` and `Trash2Icon` in edit mode. `onDeleted` prop for parent callback.
- **Order confirmation page reviews**: `OrderConfirmationReviews` component with per-product review cards, create/edit/delete dialogs, local state reactivity. `getUserReviewsForProducts` batch query.
- **User Reviews page** (`app/(root)/user/reviews/page.tsx`): Server component — list with edit/delete.
- **Purchase restriction**: `hasCompletedOrderForUser` in `db/query/orders.ts` — joins `order` + `orderItem`, filters `status = "completed"`. Guarded in both server action and server component.

### Files created
| File | Purpose |
|------|---------|
| `db/schema/review-image-schema.ts` | `reviewImage` table |
| `migrations/create-review-image.sql` | `review_image` table + index |
| `validation/review.ts` | `reviewFormSchema` + action schemas |
| `actions/reviews.ts` | Create/update/delete with image CRUD |
| `components/root/review-form.tsx` | shadcn Form review form with star picker + images |
| `components/shared/review-image-upload.tsx` | Multi-image upload component |
| `components/root/order-confirmation-reviews.tsx` | Reviews on order confirmation page |
| `components/user/user-reviews-list-wrapper.tsx` | Client wrapper for user reviews |
| `components/user/user-reviews-list.tsx` | User reviews list with edit/delete |

### Files changed
| File | Change |
|------|--------|
| `db/schema/review-schema.ts` | Added `userId`, `images: many(reviewImage)` relation |
| `db/schema/index.ts` | Added `review-image-schema` export |
| `db/query/reviews.ts` | Added batch query, types, `updateTag` |
| `db/query/orders.ts` | Added `hasCompletedOrderForUser` |
| `db/query/products.ts` | Removed legacy avg subquery (now uses `getReviewSummary`) |
| `validation/index.ts` | Added review schema exports |
| `actions/reviews.ts` | `updateTag` instead of `revalidateTag`, real `reviewId` return |
| `app/(root)/products/[slug]/page.tsx` | Real reviews + `canReview` server-side |
| `components/root/product-detail-client.tsx` | Real `reviewSummary` prop |
| `components/root/product-reviews.tsx` | Real data, form conditional on `canReview \|\| userReview` |
| `components/root/product-reviews-section.tsx` | `id`-based dedup, no `router.refresh()` |
| `app/(root)/orders/[id]/confirmation/page.tsx` | Fetches `existingReviews` server-side |
| `components/root/order-detail-view.tsx` | `DialogContent` scrollable (`max-h-[85vh] overflow-y-auto`) |
| `components/ui/pagination.tsx` | Added `min-w-9` class |
| `app/(root)/user/reviews/page.tsx` | Server component fetching user reviews |
| `components/root/layout/header.tsx` | Review link in user avatar dropdown |
| `app/(root)/user/layout.tsx` | Review link in sidebar |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors

## User Orders Pagination — Complete ✅ (2026-07-26)

### What changed
Server-side pagination for user orders page: 5 orders/page via `?page=N`. `getOrdersByUserId` accepts `{ page, pageSize }`, returns `{ orders, total, totalPages, page }`. New `OrderPageClient` component with inline `OrderCard` + `<Pagination>`. Page accepts `searchParams: Promise<...>`, wraps in `<Suspense>` with `OrdersFallback`.

### Files created
| File | Purpose |
|------|---------|
| `components/user/order-page-client.tsx` | `OrderCard` + `OrderPageClient` with pagination |

### Files changed
| File | Change |
|------|--------|
| `db/query/orders.ts` | `getOrdersByUserId` now paginated |
| `app/(root)/user/orders/page.tsx` | Wrapped in `<Suspense>`, accepts `searchParams` |
| `components/ui/pagination.tsx` | Updated usage for user orders |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors

## User Account Panel — Stage 4: Notification Preferences — Complete ✅ (2026-07-29)

### What was built
- **Investigation** — Verified: (a) zero promotional/marketing email infrastructure exists, (b) all 14 `sendEmail` call sites are purely transactional and unconditional, (c) a separate `user_preferences` table is the correct approach matching project patterns (`shipping_settings`-style `getOrCreate` fetch-or-default pattern).
- **Schema** (`db/schema/user-preferences-schema.ts`) — `user_preferences` table: `userId text PK REFERENCES "user"(id) ON DELETE CASCADE`, `promotionalEmailsOptIn boolean NOT NULL DEFAULT false`, `updatedAt timestamp NOT NULL DEFAULT now()`.
- **Migration** (`drizzle/0032_user_preferences.sql`) — Generated manually, applied via `psql -f`. `_journal.json` updated.
- **Validation** (`validation/user-preferences.ts`) — `updatePreferencesSchema` (z.object with boolean). Exported via `validation/index.ts`.
- **Query layer** (`db/query/user-preferences.ts`) — `getUserPreferences(userId)` — fetch-or-default pattern: SELECT if row exists, `{ promotionalEmailsOptIn: false }` defaults if not.
- **Actions** (`actions/user-preferences.ts`) — `updateUserPreferences(input)` with `requireUserId()` guard, Drizzle upsert (`ON CONFLICT DO UPDATE`). Zod validation. Returns `{ success: true }` or `{ success: false, message }`.
- **UI** (`components/user/notification-preferences-section.tsx`) — `"use client"` component. Auto-save toggle `<Switch>` with `useTransition`. Optimistic UI update: state changes immediately, reverts on failure. Clear copy: "You'll always receive order confirmations, booking updates, and account-related emails regardless of these settings." Bell icon + Card layout matching existing section patterns.
- **Page wiring** (`app/(root)/user/account/page.tsx`) — Added `"notifications"` tab with `BellIcon`. `NotificationsTab` async component fetches preferences server-side. Tab URL: `?tab=notifications`.

### Key design decisions
- **Auto-save on toggle** (no submit button) — Matches expectation for a single preference toggle. Immediate feedback via `useTransition` + toast.
- **Default opt-out** (`DEFAULT_OPT_IN = false`) — Promotional emails are opt-in, matching permission-based marketing best practices.
- **Transactional emails unaffected** — No changes to any `sendEmail` call site. The preference only controls eventual promotional mail.
- **`getUserPreferences` has db query layer** — even though it's only used by one page, the query/action separation matches project conventions.

### Files created
| File | Purpose |
|------|---------|
| `db/schema/user-preferences-schema.ts` | `user_preferences` table definition |
| `drizzle/0032_user_preferences.sql` | SQL migration |
| `validation/user-preferences.ts` | `updatePreferencesSchema` + type |
| `db/query/user-preferences.ts` | `getUserPreferences` fetch-or-default |
| `actions/user-preferences.ts` | `updateUserPreferences` upsert action |
| `components/user/notification-preferences-section.tsx` | Auto-save toggle UI |

### Files changed
| File | Change |
|------|--------|
| `db/schema/index.ts` | Added `user-preferences-schema` export |
| `validation/index.ts` | Added `updatePreferencesSchema` export |
| `drizzle/meta/_journal.json` | Added entry idx:32 |
| `app/(root)/user/account/page.tsx` | Added `notifications` tab + async `NotificationsTab` |

## User Account Panel — Stage 5: Security/Sessions & Account Deletion — Complete ✅ (2026-07-29)

### Investigation (pre-implementation)
- **Better Auth API audit** — Confirmed built-in session management APIs: `listSessions` (freshSessionMiddleware), `revokeSession(token)` (sensitiveSessionMiddleware), `revokeOtherSessions()`, `revokeSessions()`. `deleteUser` built-in with password re-verification and session cleanup. All available via `authClient.*` or `auth.api.*`.
- **FK audit** — 11 tables reference `user.id`. 7 cascade (session, account, address, cart, recently_viewed, wishlist, user_preferences). 4 set null (order, order_note, booking, review). All decisions correct, no changes needed.
- **Guest field gap** — Registered-user orders set `guestName`/`guestEmail` = `undefined`. After account deletion, `userId` → NULL and guest fields are also NULL, leaving the order with no customer identity. Same for bookings. **Fixed via `beforeDelete` hook.**

### What was built
- **`lib/auth.ts`** — Enabled `deleteUser.enabled` with `beforeDelete` hook that snapshots `user.name`/`user.email` into `order.guestName`/`guestEmail` and `booking.guestName`/`guestEmail` before the user row is deleted. Set `session.freshAge` to 604,800 (7 days, matching `expiresIn`) so the Security tab never fails freshness for a valid session. Added `import { eq } from "drizzle-orm"`.
- **`actions/sessions.ts`** — Three server actions: `getSessions()` (wraps `auth.api.listSessions` with try/catch fallback), `revokeSession(token)` (wraps `auth.api.revokeSession`), `revokeOtherSessions()` (wraps `auth.api.revokeOtherSessions`). All guarded by `requireUser()`.
- **`components/user/sessions-section.tsx`** — `"use client"` component. Calls `getSessions()` on mount, renders session cards with parsed UA (browser + OS), IP address, relative creation date. Current session identified by comparing `session.id` from `useSession()` — marked with "Current device" badge, no revoke button. Non-current sessions have a "Revoke" button. "Log out other devices" bulk action button. Inline UA parser — no external dependency.
- **`components/user/delete-account-dialog.tsx`** — `Dialog`-based confirmation dialog. Clear consequence copy: 3 deleted bullets (addresses/cart/wishlist, recently viewed, notification prefs) + 3 preserved bullets (order history, booking history, reviews with snapshot name). Password field for re-verification. Calls `authClient.deleteUser({ password })`. `INVALID_PASSWORD` shown inline. On success, redirects to `/account-deleted`.
- **`app/(root)/account-deleted/page.tsx`** — Static confirmation page. "Account deleted — you have been signed out." Links to home and /shop.
- **`app/(root)/user/account/page.tsx`** — Added "Security" tab (`ShieldIcon`). `SecurityTab` component renders `<SessionsSection />`, `<Separator />`, `<DeleteAccountDialog />`.

### Key design decisions
- **`beforeDelete` hook for guest field snapshotting** — Runs inside Better Auth's deletion flow, before the user row is deleted and cascade/set-null fires. Atomic: if `beforeDelete` throws, deletion doesn't proceed. No separate server action, no race condition.
- **`freshAge` set to 7 days** — Matches `expiresIn`, so the Security tab works for any valid session. Prevents the common "broken on return visit" failure mode. Sensitive operations (revoke, delete) use `sensitiveSessionMiddleware` (bypass cookie cache) not freshness.
- **Server actions for session operations** — Uses `auth.api.authMethod()` pattern rather than `authClient.authMethod()` client-side, for authoritative session reads with proper headers.
- **`Dialog` not `AlertDialog`** — Project doesn't have `alert-dialog.tsx` installed; uses existing `dialog.tsx` with controlled open/close state.

### Files created
| File | Purpose |
|------|---------|
| `actions/sessions.ts` | Server actions: `getSessions`, `revokeSession`, `revokeOtherSessions` |
| `components/user/sessions-section.tsx` | Active sessions list with UA parsing, current-device badge, revoke per-session, bulk action |
| `components/user/delete-account-dialog.tsx` | Account deletion dialog with consequence copy + password re-entry |
| `app/(root)/account-deleted/page.tsx` | Post-deletion confirmation page |

### Files changed
| File | Change |
|------|--------|
| `lib/auth.ts` | Added `eq` import, `session.freshAge: 604800`, `user.deleteUser.enabled` + `beforeDelete` hook |
| `app/(root)/user/account/page.tsx` | Added "Security" tab with sessions section + delete account dialog |

### Post-implementation update — OAuth-only deletion flow + forensic logging

- **Investigation**: Confirmed Better Auth v1.6.20 has **no OAuth re-authentication API** — no `reauthenticate`, `stepUp`, or `verify-identity` exists. `signIn.social()` while logged-in creates a new session but doesn't invalidate the old one; `linkSocial` verifies OAuth account control but doesn't issue a new session.
- **Per-action `freshAge`** checked: Better Auth's `deleteUser` always reads the **global** `session.freshAge` — no per-action override is possible without modifying library source.
- **`hasPassword` branching**: `app/(root)/user/account/page.tsx` `SecurityTab` now queries `account` table for `providerId="credential"` and passes `hasPassword` boolean to `DeleteAccountDialog`. Password users see the existing password field → `deleteUser({ password })`. OAuth-only users see a **"Type DELETE to confirm"** text-match input → `deleteUser()` without password (relies on 7-day session freshness).
- **Forensic logging**: `lib/auth.ts` `beforeDelete` hook checks `account` table for `providerId="credential"`. If none found (OAuth-only user), logs `console.warn("[account-deletion] OAuth-fallback (session freshness only, no live re-auth): user=..., email=..., timestamp=...")` — fires for every deletion that bypasses password verification regardless of UI path.
- **Exact-match confirmation**: `canSubmit = confirmText === "DELETE"` — case-sensitive, exact match. `"delete"` and `"Delete"` are rejected.

### Files changed (final)
| File | Change |
|------|--------|
| `lib/auth.ts` | Added `account` table query + `console.warn` in `beforeDelete` for OAuth-only deletions |
| `components/user/delete-account-dialog.tsx` | Accepts `hasPassword` prop; branches UI: password input + `{ password }` call, or "Type DELETE" + no-password call |
| `app/(root)/user/account/page.tsx` | `SecurityTab` async, queries `account` for `providerId`, passes `hasPassword` to dialog |

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — 0 new errors (all 47 pre-existing)

## Bug Fixes Batch 2 — Codebase Hardening — Complete ✅ (2026-07-29)

### What was fixed (11 issues)

1. **`lib/auth.ts` — beforeDelete wrapping + freshAge reduction**:
   - Each DB operation in `beforeDelete` wrapped in its own try-catch so a failure to snapshot orders/bookings never blocks user deletion
   - Account provider check also wrapped in try-catch for resilience
   - `console.warn` timestamp removed from OAuth log (redundant with ISO log timestamp)
   - `freshAge` reduced from 604800 (7 days) to 86400 (1 day) — shorter window for session-freshness-gated operations

2. **`actions/sessions.ts` — requireUser() moved inside try/catch**:
   - `requireUser()` called inside try block in all 3 functions (`getSessions`, `revokeSession`, `revokeOtherSessions`)
   - Auth failures now return structured `{ success: false, message }` instead of throwing uncaught errors
   - Error messages preserved from the thrown Error (not generic)

3. **`actions/user-preferences.ts` — requireUserId() moved inside try/catch**:
   - `requireUserId()` moved into try block, after Zod validation
   - Auth failures return `{ success: false, message }` with the actual error message

4. **`components/user/delete-account-dialog.tsx` — OAuth copy fixed**:
   - Changed "Since you signed in with Google" → "Since you signed in with a social account" (not Google-specific)
   - Added session-freshness advisory: "If you haven't signed in recently, please sign out and sign in again first."

5. **`components/root/review-form.tsx` — DOM-free rating picker**:
   - Removed `document.querySelectorAll` + `classList.toggle` for star hover (fragile DOM manipulation)
   - Replaced with `hoveredRating` React state + computed `isActive` per star
   - `onMouseEnter`/`onMouseLeave` now just call `setHoveredRating`
   - Removed `crypto.randomUUID()` fallback for `onCreated` ID — `createReview` always returns `reviewId`

6. **`components/root/product-reviews-section.tsx` — handleRefresh wired**:
   - Changed no-op `useCallback(() => {}, [])` to `useCallback(() => { router.refresh() }, [router])`
   - Added `useRouter` import from `next/navigation`

7. **`components/root/order-confirmation-reviews.tsx` — Close button fix**:
   - Success-state Close button called `onDeleted` which nullified the review
   - Changed to `handleCloseSuccess` which calls `onSaved` (just closes the dialog without modifying state)

8. **`db/query/user-preferences.ts` — credential-account query extraction**:
   - Added `hasCredentialAccount(userId)` — reusable helper querying `account.providerId`
   - Added `account` import to the existing query file

9. **`app/(root)/user/account/page.tsx` — inline query replaced**:
   - `SecurityTab` now calls `hasCredentialAccount(userId)` instead of raw DB query
   - Removed unused `drizzle-orm`, `db`, `* as schema` imports

10. **`context/ui-registry.md` — ProductReviews + ProductReviewsSection contracts**:
    - Added full component contract entries for both components with props, state, and pattern notes

---

## Promotional Email Blast System — Complete ✅ (2026-07-29)

### What was built

1. **`db/schema/promotional-email-schema.ts`** — `promotional_email_log` table (id PK, subject, body, sentByUserId FK → user.id ON DELETE SET NULL, totalRecipients, successCount, failureCount, sentAt defaultNow). Exported from `db/schema/index.ts`.

2. **`db/schema/user-preferences-schema.ts`** — Replaced 4-line stale comment ("NOTE: Stored but NOT yet read...") with concise one-line reference to `lib/email/promotional.ts`.

3. **`lib/email.ts`** — Extended `sendEmail` with optional `html` parameter (Nodemailer supports both fields natively). Backward compatible — exists transactional call sites unchanged.

4. **`lib/email/promotional.ts`** — Core reusable `sendPromotionalEmailToOptedInUsers()` function:
   - Single JOIN query (`user` + `user_preferences` WHERE `promotional_emails_opt_in = true`) — no N+1
   - Sequential per-recipient try/catch loop calling `sendEmail({ to, subject, text: stripHtml(body), html: body })`
   - HTML-to-plain-text conversion via `stripHtml()` helper for `text` fallback
   - One failure never stops the rest (per-error isolation pattern matching providers/orders)
   - Inserts `promotionalEmailLog` row with final counts
   - Returns `{ totalRecipients, successCount, failureCount, logId }`
   - Empty opted-in list: loop skipped, log records 0/0/0

5. **`actions/promotional-email.ts`** — Three admin-guarded server actions:
   - `getOptedInRecipientCount()` — Single COUNT query for preview
   - `sendPromotionalEmail(input)` — Validates subject/body, calls core function with `sentByUserId` from session, `revalidatePath("/admin/marketing")`
   - `getSendHistory()` — Joins promotional_email_log with user for `sentByName`, ordered by `sentAt DESC`
   - Exact same `requireAdmin()` pattern as `actions/brands.ts` and all other admin actions

6. **`app/admin/marketing/page.tsx`** — Server component with `<Suspense>` fallback, fetches recipient count + send history in parallel, passes as props.

7. **`components/admin/marketing/marketing-workspace.tsx`** — Full `"use client"` workspace:
   - **Compose**: `<Input>` for subject + `<RichTextEditor>` (Tiptap) for body
   - **Preview**: Recipient count in `rounded-lg border bg-muted/30 p-4` bar
   - **Confirm**: `<ConfirmDialog>` with `confirmVariant="default"` (not destructive)
   - **Send**: `useTransition` for loading, toast on success/error, `router.refresh()` after send
   - **Result**: Stat cards (green `CheckCircle2` / red `AlertCircle` / muted `Send`) with `text-2xl font-bold` values
   - **History**: `<Table>` with Sent At, Subject (truncated), Recipients, Succeeded, Failed — failure/success badges with semantic colors

8. **`constants/index.ts`** — Added `marketing` group to `ADMIN_DASHBOARD_DATA` with `Send` icon from lucide-react.

9. **`types/index.ts`** — Added `marketing: NavMainItem[]` to `AdminSidebarData` type.

10. **`drizzle/0033_promotional_email_log.sql`** — Migration SQL. `drizzle/meta/_journal.json` updated with entry #33.

11. **`context/ui-registry.md`** — Added `Admin Marketing Workspace` entry with full pattern contract.

### Files created
| File | Purpose |
|------|---------|
| `db/schema/promotional-email-schema.ts` | `promotional_email_log` table |
| `lib/email/promotional.ts` | Core `sendPromotionalEmailToOptedInUsers()` |
| `actions/promotional-email.ts` | `requireAdmin()`-guarded server actions |
| `app/admin/marketing/page.tsx` | Server component admin page |
| `components/admin/marketing/marketing-workspace.tsx` | Compose form + result + send history |
| `drizzle/0033_promotional_email_log.sql` | Migration SQL |

### Files changed
| File | Change |
|------|--------|
| `db/schema/index.ts` | Added `promotional-email-schema` export |
| `db/schema/user-preferences-schema.ts` | Replaced stale comment |
| `lib/email.ts` | Added optional `html` parameter to `sendEmail` |
| `constants/index.ts` | Added `marketing` nav group with `Send` icon |
| `types/index.ts` | Added `marketing` to `AdminSidebarData` |
| `drizzle/meta/_journal.json` | Added entry #33 |
| `context/ui-registry.md` | Added Admin Marketing Workspace entry |

### Edge cases handled
- Empty opted-in list → loop zero iterations, log records 0/0/0, no emails sent
- Per-recipient failure isolation → try/catch `continue`, one bad address never stops the rest
- Admin only → `requireAdmin()` on every action (exact same pattern as all other admin actions)
- Race condition (user opts-out during send) → Acceptable per spec
- Rich text body → sent as `html` with auto-generated `text` fallback via `stripHtml()`
- No N+1 → single JOIN query for recipient list

### Verification
- `npx tsc --noEmit` — 0 errors
- `npm run lint` — baseline unchanged (7 errors, 37 warnings, all pre-existing)
- Apply migration: `psql -f drizzle/0033_promotional_email_log.sql` (since `db:migrate` hangs)

---

## Admin NavUser Moved to Header — Complete ✅ (2026-07-29)

### What was done

1. **`components/admin/layout/nav-user.tsx`** — Added `variant="sidebar" | "header"` prop:
   - `header` variant: Renders a simple avatar button (`Button variant="ghost" size="icon"`) with no sidebar wrappers (`SidebarMenu`/`SidebarMenuButton`), dropdown opens downward (`side="bottom"`), shows only the avatar (no name/email/chevron)
   - `sidebar` variant: Unchanged — retains original sidebar-footer layout with name, email, `ChevronsUpDownIcon`, and `useSidebar()` for dropdown side
   - Dropdown content extracted to shared `userDropdown` JSX fragment — identical for both variants
   - All `AvatarFallback` instances now show first-letter initial via `user.name?.charAt(0)?.toUpperCase() || "U"` (was hardcoded `"CN"`)

2. **`components/admin/layout/header.tsx`** — Converted to `"use client"`:
   - Added `useSession()` from `@/lib/auth-client`
   - Added `<NavUser user={user} variant="header" />` at the right end (`ml-auto`)
   - Header layout changed from `items-center gap-2 px-4` to `flex flex-1 items-center gap-2 px-4` to allow the right-side push

3. **`components/admin/layout/app-sidebar.tsx`** — Cleaned up:
   - Removed `NavUser` import and `<SidebarFooter>` containing `<NavUser user={user} />`
   - Removed unused `useSession()` import and the `user` object construction
   - Removed `SidebarFooter` import (no longer needed)

4. **Avatar styling** — All `AvatarFallback` instances updated:
   - Added `bg-primary text-primary-foreground` classes (primary background with white text)
   - Applied to header trigger, dropdown preview, and sidebar variant
   - `rounded-lg` preserved on sidebar and dropdown preview avatars; header avatar uses default `rounded-full` from the `size="icon"` button

### Files changed
| File | Change |
|------|--------|
| `components/admin/layout/nav-user.tsx` | Added `variant` prop, avatar initials, bg-primary styling |
| `components/admin/layout/header.tsx` | Converted to client component, added NavUser on right |
| `components/admin/layout/app-sidebar.tsx` | Removed NavUser from sidebar footer, cleaned up imports |

### Verification
- `npx tsc --noEmit` — 0 errors
- Build plan P3 updated accordingly
