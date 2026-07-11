# Progress Tracker

> **2026-07-11** — Nav dropdown → Shop category filter (navigation data, descendant-aware query, shop page, ProductListing query-mode)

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

## Next Steps
1. Build services booking system (Consult Vet, grooming)
2. Admin dashboard with analytics
3. (fix pre-existing) `actions/check-email.ts:57-93` — `domainHasMailServer` fails closed on DNS/GitHub errors; `require()` at line 35 throws in ESM runtime
