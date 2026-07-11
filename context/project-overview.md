# WhiskerCare Hub — Project Overview

## Project Identity
- **Name**: WhiskerCare Hub (formerly "pet-ecommerce2.0")
- **Tagline**: "From Grooming to Goodies — we've got your pet covered."
- **Type**: Full-stack pet e-commerce platform with services booking
- **Stack**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, Better Auth, Drizzle ORM, PostgreSQL

## Core Purpose
A pet care e-commerce website where users can:
1. **Shop products** — Pet food (dry, wet, fresh, prescription), grooming tools, toys, accessories, pharmacy items, treats
2. **Browse by category** — Cats, Dogs, Birds, Pharmacy, Shop by Breed
3. **Book services** — Veterinary consultations ("Consult Vet"), grooming appointments
4. **Manage account** — Orders, wishlist, reviews, profile
5. **Admin dashboard** — Content management, analytics (planned)

## Architecture Summary

### Routing Structure (App Router)
```
app/
├── (root)/                 # Public storefront
│   ├── layout.tsx          # Header + main + CartProvider + WishlistProvider
│   ├── page.tsx            # Hero carousel + CategorySection + BrandSection
│   ├── search/page.tsx     # Search results page with Suspense skeleton
│   ├── shop/page.tsx       # All products listing (SSR with filters)
│   ├── categories/[slug]/page.tsx  # Category-specific product listing
│   ├── products/[slug]/page.tsx    # Product detail with variant selector
│   ├── checkout/page.tsx   # Checkout form (auth-guarded)
│   └── orders/[id]/confirmation/page.tsx  # Order confirmation
├── (auth)/
│   ├── login/page.tsx      # Login page with redirectTo support, Suspense-wrapped
│   ├── signup/page.tsx     # Signup page with Form + PasswordStrength + email validation, Suspense-wrapped
│   └── verify-email/page.tsx  # OTP code input page, Suspense-wrapped
├── admin/                  # Admin panel (protected)
│   ├── layout.tsx          # Sidebar + header
│   ├── dashboard/page.tsx  # Placeholder
│   ├── products/page.tsx   # Product CRUD workspace
│   ├── categories/page.tsx # Category CRUD workspace
│   └── brands/page.tsx     # Brand CRUD workspace
├── user/                   # User dashboard (protected)
│   ├── layout.tsx          # Basic wrapper (reuses admin sidebar)
│   ├── dashboard/page.tsx  # Placeholder with template UI
│   ├── dashboard/orders/page.tsx  # Order history
│   └── wishlist/page.tsx   # Wishlist page
└── api/auth/[...all]/      # Better Auth API handler
```

### Key Directories
- `components/root/` — Public UI (header, mobile-nav, hero-carousel, search-bar, search-results, product-card, product-detail-client, product-image-gallery, product-listing, cart-context, cart-drawer, checkout-form, product-page-client)
- `components/admin/` — Admin UI (sidebar, header, nav components, category/, brands/, products/, hero-section/)
- `components/ui/` — shadcn/ui components (40+ installed)
- `lib/` — Auth config (server + client), navigation data, utils, cart (localStorage), upload
- `db/` — Drizzle schema (auth, product, cart-order, hero-carousel), connection, migrations, seeds, query layer
- `db/query/` — Cached read queries (products, categories, brands, hero-carousel, orders)
- `db/schema/` — Drizzle table definitions (auth-schema, product-schema, cart-order-schema, hero-carousel-schema)
- `actions/` — Server actions (products, category, brands, cart, orders, hero-carousel, sign-in, upload, wishlist, check-email)
- `validation/` — Zod schemas for all admin forms (product, variant, category, brand, hero carousel, auth)
- `constants/` — Sidebar data, action links
- `proxy.ts` — Next.js 16 route protection middleware

## Tech Stack Details

### Authentication (Better Auth v1.6)
- Email/password + Google OAuth
- Drizzle adapter (PostgreSQL)
- `nextCookies()` plugin for session management (must be last in plugins array)
- `emailOTP` plugin for email verification with Nodemailer
- `rateLimit` plugin (enabled, production-only, memory storage)
- Custom `role` field on user (`"user"` | `"admin"`)
- Server action for sign-in with server-side redirect
- Client hook: `useSession()` from `authClient`
- Auth pages wrapped in `Suspense` for `useSearchParams()`

### Database (Drizzle ORM + PostgreSQL)
- **18 tables** across 4 schema files: auth (4), product (6), cart/order (4), hero carousel (4) + wishlist (1)
- **pg_trgm extension** with GIN index on `product.name` for performant search (`ILIKE '%term%'` via index scan)
- Product domain: `product`, `product_variant`, `product_image`, `product_category`, `category`, `brand`
- Cart/order domain: `cart`, `cart_item`, `order`, `order_item`
- Pricing model: **variant-first** — `product_variant` holds price, salePrice, stock, weight, description; product holds only `currency`
- Cart: guest via localStorage, user via DB, merged on login
- Migrations: `0000`–`0008` applied (`0008_light_sheva_callister.sql` — composite FK on productImage)
- SSL configurable via `DB_SSL` env var

### UI System
- **Tailwind CSS v4** with CSS variables (OKLCH color space)
- **shadcn/ui** — 40+ components installed via CLI
- **Fonts**: Plus Jakarta Sans (UI/headings), Geist Mono (code)
- **Color theme**: Amber/orange primary (`oklch(0.555 0.163 48.998)`)
- **Dark mode**: Class-based (`.dark`) but app forces `light` class on `<body>`
- **Icons**: Lucide React

### Navigation & Layout
- **Header**: Primary background (`bg-primary`), sticky, mega-menu dropdowns via `NavigationMenu`
- **Mobile Nav**: Sheet-based slide-out (hidden on desktop)
- **Search**: `cmdk` Command palette with recent/trending/suggestions
- **Hero**: Embla Carousel with responsive images, overlay copy, CTA content, and configurable autoplay/loop/arrows/dots
- **Admin Sidebar**: Collapsible (icon/offcanvas), shadcn Sidebar primitives

### Route Protection (`proxy.ts`)
- Next.js 16 `proxy` export (replaces middleware)
- Matches `/admin/:path*`, `/user/:path*`, `/login`, `/signup`, `/verify-email`
- Unauthenticated → `/login` with `?redirectTo` param preserving intended destination
- Authenticated on auth pages → checks `redirectTo` param, then Referer, then role-based dashboard
- Unknown/undefined role → redirects to `/login` (prevents infinite loop)
- Wrong role: admin on `/user/*` → `/admin`, user on `/admin/*` → `/user`

## Current State (as of 2026-07-08)

### ✅ Complete
- Next.js 16 + MCP devtools configured
- Public header with mega-menu, search, avatar dropdown, cart
- Mobile navigation sheet
- Hero carousel (database-driven slides with overlay copy and responsive images)
- Login page (branded split layout, social auth buttons)
- Better Auth wired (server + client, email/password + Google)
- Admin seed (admin@whiskercare.com)
- Route protection proxy
- Admin layout (sidebar + header + breadcrumb)
- User layout (reuses admin sidebar structure)
- **Full product domain schema** — Product, variant, image, category, brand with relations and constraints
- **Cart & order schema** — Cart, cart_item, order, order_item with FK constraints
- **Product query layer** — Cached reads: getProducts, getProductById/Slug, getFilteredProducts (with category/brand/price/tags/search/sort/pagination), getFeaturedProducts
- **Product server actions** — Full CRUD with variant/image management, Zod validation, caching
- **Admin product workspace** — Split-view with inline editor (basic info, variants, images, categories, tags, settings)
- **Admin category workspace** — Split-view with recursive tree, inline editor, cycle-safe updates
- **Admin brand workspace** — Split-view with flat list, inline editor, logo upload
- **Public shop page** — All products with filter sidebar, sort, pagination
- **Public category listing** — Category-filtered products with full filter/sort/pagination
- **Public product detail** — Image gallery (thumbnail carousel), variant selector, quantity stepper, add to cart
- **Cart system** — Guest localStorage + user DB cart with login merge, CartProvider context, drawer sheet
- **Checkout flow** — Auth-guarded checkout form with transactional order creation
- **Order confirmation & history** — Post-checkout confirmation page, user dashboard order list
- **Validation layer** — Zod schemas for all admin forms (product, variant, category, brand, hero carousel slide/settings)
- **Variant-first pricing** — All sellable fields (price, stock, weight, description) moved to product_variant
- **Variant-linked images** — product_image.variantId FK allows filtering gallery by selected variant
- **Hydration-safe patterns** — useSyncExternalStore for cart badge, conditional rendering of zero-count badges
- **Security hardening** — 22+ data-integrity + ownership vulnerabilities fixed (cart guards, file cleanup ordering, order atomicity, path traversal protection)
- **Composite FK enforcement** — `productImage(variantId, productId)` → `productVariant(id, productId)` with `ON DELETE CASCADE` at DB level; migration 0008 applied
- **Code review fixes** — 6 issues resolved (carousel seed state, invalid Tailwind token, emoji replacement, duplicate function extraction, featured check alignment, comment removal)
- **Cart quantity bug fixes** — Fixed `getDbCart` missing `cartId` filter (root cause of +1-every-add), changed `syncGuestCartWithDb` from merge to replace (prevents doubling on logout→login), added logout persistence (saves DB cart items to guest cart on logout), created unique index on `(cartId, productId, variantId)` in DB
- **Wishlist badge** — New `WishlistBadgeButton` component in header showing wishlist item count, matching cart badge pattern
- **`createCategory showOnHome` fix** — Added missing `showOnHome` field to INSERT values in `createCategory` server action
- **Shared navigation logic** — `buildNavItems` extracted to `lib/navigation-data.ts`, used by both header and mobile nav
- **Seed real product data** — 20 products across Dogs/Cats food/treats/toys with ~50 variants, 6 brands, placeholder SVGs, Tiptap HTML content
- **Registration page** — Branded split-layout signup at `/signup` with react-hook-form + Zod validation, PasswordStrength meter, email availability check (disposable/invalid detection via GitHub blocklist + DNS-over-HTTPS), Google (redirectTo-aware) + disabled Facebook OAuth, Suspense-wrapped
- **Email verification (OTP)** — Nodemailer transporter (`lib/email.ts`), `emailOTP` plugin with 5-min expiry, 6-digit code input page at `/verify-email` with paste/auto-submit/resend cooldown
- **Auth hardening** — Rate limiting (Better Auth built-in, production-only), disposable email blocklist (live GitHub fetch + npm fallback), DNS-over-HTTPS domain validation, password strength meter (5 rules)
- **RedirectTo flow** — All auth pages preserve `?redirectTo` param for post-login/verify navigation; validated as safe relative path before use
- **Logout redirect** — Redirects to home page (`/`) instead of `/login`

### ✅ Complete (Search)
- **Search results page** — `/search?q=...` with `generateMetadata` for SEO, Suspense skeleton fallback, server component using `getFilteredProducts({ search })` for RSC-powered initial fetch
- **Search results client** — Lean `SearchResults` component with product grid, sort dropdown, pagination, result count, empty state handling
- **Search bar navigation wiring** — Header SearchBar `onSelect` handlers and Enter key navigate to `/search?q=...` via `navigateToSearch` helper
- **pg_trgm GIN index** — Migration `0011` enabling trigram extension + GIN index on `product.name` for performant `ILIKE` searches
- **Click-outside close** — Suggestion dropdown closes on click outside search container (mousedown listener)
- **Lazy suggestions fetch** — Suggestions fetched on focus only (not on mount), eliminating unnecessary network call on page load
- **Search text persistence** — Input text preserved after navigating to search results page (no `setValue("")` on navigation)
- **Recently Viewed section** — Logged-in users see up to 10 most-recently-viewed products on the landing page (after hero, before Hot Picks); non-blocking upsert on product view; guests see nothing; reuses `LandingSectionCarousel` for rendering

### ⏳ In Progress / Gaps
- **No services booking UI** — "Consult Vet" nav item has no page
- **Admin dashboard empty** — Placeholder only
- **User dashboard template** — Copied from shadcn example, not real
- **Auth not in public header** — Login button doesn't check session
- **NavUser disabled in admin sidebar** — Commented out

## Next Priorities (from progress-tracker.md)
1. Build services booking system (Consult Vet, grooming)
2. Admin dashboard with analytics
3. (fix pre-existing) `actions/check-email.ts` — `domainHasMailServer` fails closed on DNS errors; `require()` breaks ESM runtime

## Environment Variables (`.env`)
```
DATABASE_URL=postgresql://...
BETTER_AUTH_SECRET=...
BETTER_AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
ADMIN_EMAIL=admin@whiskercare.com
ADMIN_PASSWORD=...
ADMIN_NAME=Admin User
DB_SSL=false
SMTP_HOST=...
SMTP_PORT=587
SMTP_USER=...
SMTP_PASSWORD=...
SMTP_FROM=...
```

## Scripts
```json
"dev": "next dev"
"build": "next build"
"start": "next start"
"lint": "eslint"
"db:generate": "drizzle-kit generate"
"db:migrate": "drizzle-kit migrate"
"db:push": "drizzle-kit push"
"db:studio": "drizzle-kit studio"
"db:seed:admin": "tsx ./db/seed/admin-seed.ts"
"db:seed:categories": "tsx ./db/seed/category-seed.ts"
"db:seed:products": "tsx ./db/seed/category-seed.ts && tsx ./db/seed/product-seed.ts"
"seed:admin": "tsx ./db/seed/admin-seed.ts"
```
