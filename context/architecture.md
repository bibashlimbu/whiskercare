# Architecture

## Stack

| Layer              | Tool                                            | Purpose                                                        |
| ------------------ | ----------------------------------------------- | -------------------------------------------------------------- |
| Framework          | Next.js 16 (App Router)                         | Full-stack framework — Server Components, Route Handlers, Server Actions |
| UI Runtime         | React 19                                        | Component runtime (with React Compiler)                        |
| Language           | TypeScript (strict)                             | Throughout                                                     |
| Styling            | Tailwind CSS v4 + shadcn/ui                     | Utility-first styling with design tokens (OKLCH CSS variables) |
| Icons              | lucide-react                                     | Icon set                                                       |
| Toasts             | sonner                                          | User-facing notifications                                     |
| Auth               | Better Auth v1.6                                | Email/password + Google OAuth, Drizzle adapter, emailOTP      |
| ORM                | Drizzle ORM                                     | Type-safe PostgreSQL access                                   |
| Database           | PostgreSQL                                      | Primary datastore (DATABASE_URL, optional SSL via DB_SSL)     |
| Migration tool     | drizzle-kit                                     | Schema generation + migration                                 |
| Search UX          | cmdk                                            | Command palette (search suggestions)                          |
| Carousel           | embla-carousel-react                            | Hero carousel                                                  |
| Rich text          | @tiptap/react                                   | Product description editor (admin)                            |
| Validation         | zod                                             | Server + client form validation                               |
| Email transport    | Nodemailer                                      | SMTP (OTP verification emails)                                |
| Dev tooling        | next-devtools-mcp                               | Next.js 16 MCP diagnostics + browser automation               |

---

## Folder Structure

```
/
├── AGENTS.md
├── CLAUDE.md
├── context/
│   ├── project-overview.md
│   ├── architecture.md                         → This file
│   ├── ui-tokens.md
│   ├── ui-rules.md
│   ├── ui-registry.md
│   ├── code-standards.md
│   ├── library-docs.md
│   ├── build-plan.md
│   └── progress-tracker.md
├── app/
│   ├── layout.tsx                              → Root layout (Header + Footer + providers)
│   ├── page.tsx                                → Homepage (hero carousel + categories + brands)
│   ├── (root)/
│   │   ├── layout.tsx                          → Storefront layout (CartProvider + WishlistProvider)
│   │   ├── shop/page.tsx                       → All products listing (filter sidebar + sort + pagination)
│   │   ├── categories/[slug]/page.tsx         → Category-filtered product listing
│   │   ├── products/[slug]/page.tsx           → Product detail (gallery, variant selector, add to cart)
│   │   ├── search/page.tsx                     → Search results (?q=)
│   │   ├── checkout/page.tsx                   → Auth-guarded checkout form
│   │   └── orders/[id]/confirmation/page.tsx  → Order confirmation
│   ├── (auth)/
│   │   ├── login/page.tsx                      → Login (redirectTo-aware, Suspense-wrapped)
│   │   ├── signup/page.tsx                     → Signup (Zod + PasswordStrength + email check)
│   │   └── verify-email/page.tsx               → OTP code input page
│   ├── admin/                                  → Admin panel (protected)
│   │   ├── layout.tsx                          → Sidebar + header
│   │   ├── dashboard/page.tsx                  → Placeholder
│   │   ├── products/page.tsx                   → Product CRUD workspace (split view)
│   │   ├── categories/page.tsx                 → Category CRUD workspace (split view)
│   │   ├── brands/page.tsx                     → Brand CRUD workspace (split view)
│   │   └── hero-section/page.tsx               → Hero carousel CRUD workspace
│   ├── user/                                   → User dashboard (protected)
│   │   ├── layout.tsx                          → Reuses admin sidebar
│   │   ├── dashboard/page.tsx
│   │   ├── dashboard/orders/page.tsx           → Order history
│   │   └── wishlist/page.tsx                   → Wishlist page
│   └── api/
│       ├── auth/[...all]/route.ts              → Better Auth handler
│       └── search/suggestions/route.ts         → Product name suggestions (q-filtered ILIKE)
├── components/
│   ├── ui/                                     → shadcn/ui primitives only
│   ├── root/                                   → Public storefront UI
│   │   ├── header.tsx                          → Sticky primary header, mega-menu, search, cart
│   │   ├── mobile-nav.tsx                      → Sheet slide-out nav
│   │   ├── hero-carousel.tsx                   → Embla carousel
│   │   ├── search-bar.tsx                      → cmdk search palette
│   │   ├── search-results.tsx / product-listing.tsx → Result grids with sort/pagination/filters
│   │   ├── product-card.tsx / product-detail-client.tsx / product-image-gallery.tsx
│   │   ├── cart-context.tsx / cart-drawer.tsx  → Cart state + drawer
│   │   ├── wishlist-toggle-button.tsx / wishlist-context.tsx
│   │   └── checkout-form.tsx                    → Checkout mutation
│   ├── admin/                                  → Admin UI (sidebar, workspaces, editors)
│   └── homepage/                               → Hero / category / brand sections
├── actions/                                    → Server Actions (UI mutations)
│   ├── products.ts / category.ts / brands.ts / hero-carousel.ts → Admin CRUD
│   ├── cart.ts / orders.ts / wishlist.ts       → Storefront mutations
│   ├── sign-in.ts / check-email.ts / upload.ts → Auth + media
├── db/
│   ├── index.ts                               → Drizzle client (pg)
│   ├── schema/                                → Table definitions (auth, product, cart-order, wishlist, review, hero-carousel)
│   ├── query/                                 → Cached read queries (products, categories, brands, orders, wishlist, hero-carousel)
│   ├── seed/                                  → Seed scripts (admin, category, product, review)
│   └── drizzle/                               → Migrations
├── lib/
│   ├── auth.ts                                → Better Auth server config
│   ├── auth-client.ts                         → Better Auth client
│   ├── email.ts                               → Nodemailer transporter
│   ├── upload.ts                              → Image upload + path-traversal-safe deletion
│   ├── navigation-data.ts                     → Shared buildNavItems()
│   ├── cart.ts                                → Guest (localStorage) cart helpers
│   ├── wishlist.ts                            → Guest wishlist helpers
│   └── product-reviews-data.ts                → Static mock reviews (legacy; superseded by review table)
├── validation/                                → Zod schemas (product, category, brand, hero-carousel, auth)
├── constants/                                 → Sidebar data, action links
└── proxy.ts                                   → Next.js 16 route protection (replaces middleware)
```

---

## System Boundaries

| Folder        | Owns                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------- |
| `app/`        | Pages and API routes only. No business logic.                                                     |
| `actions/`    | Server Actions for UI-triggered mutations (admin CRUD, cart, orders, wishlist, auth, upload).    |
| `db/query/`   | All read queries. Cached via `"use cache"` + `cacheTag`/`cacheLife`. Never called from client.   |
| `components/` | UI only. No direct DB calls. Client components receive data as props from Server Components.    |
| `lib/`        | Third-party client init (auth, email, upload) and shared helpers/utilities only.                |
| `validation/` | Zod schemas shared across server actions and client forms.                                       |
| `proxy.ts`    | Route protection + redirectTo orchestration. No page rendering.                                  |

**Client vs Server split:**
- Server Components fetch via `db/query/*` and pass rows to Client Components as props.
- Client Components manage local UI state (selected filters, drawer open, form fields) and call Server Actions / Route Handlers.
- Filtering (brand, price, stock status, rating, category) is **server-side**: filters live in the URL as search params; a filter change triggers a full RSC round-trip. The URL is the source of truth.
- Product detail is a Server Component; interactive bits (variant select, quantity, add-to-cart) are in `product-detail-client.tsx` (`"use client"`).

---

## Data Flow

### Public Product Listing (Server-Side Filtering)

```
User clicks a filter (brand / price / stock / rating / category) in ProductListing
        ↓
Local state updates for responsive highlight
        ↓
router.push("/shop?brand=...&minPrice=...&stockStatus=...&minRating=...&sort=...")  (URL = source of truth)
        ↓
Server Component (shop/page.tsx or categories/[slug]/page.tsx) reads searchParams
        ↓
getFilteredProducts({ brandId, minPrice, maxPrice, stockStatus, minRating, tags, sort, page, pageSize })
        ↓
Drizzle builds SQL (category subquery, brand eq, price EXISTS subquery, stock EXISTS subquery,
                   rating AVG subquery, tags && overlap, ILIKE search) → PostgreSQL
        ↓
Results + total + totalPages returned and passed as props to <ProductListing key={filterKey} />
        ↓
key remounts client component with fresh server data
```

### Cart / Checkout

```
User adds to cart (guest: localStorage; user: POST via Server Action)
        ↓
Guest cart enriched server-side (enrichGuestCartItems) — product metadata never stored in localStorage
        ↓
On login: guest cart merged into DB cart (replace strategy; unique (cartId, productId, variantId))
        ↓
Checkout form (auth-guarded) → placeOrder Server Action
        ↓
Zod validation → transactional order insert + stock decrement (row-locked, conditional UPDATE)
        ↓
revalidateTag(cart-*, orders-*) → redirect to confirmation page
```

### Authentication

```
User submits login / signup (client) or triggers Google OAuth
        ↓
Better Auth handles session; nextCookies() captures Set-Cookie
        ↓
Proxy.ts guards /admin/* and /user/* — unauthenticated → /login?redirectTo=<path>
        ↓
On success, redirectTo (validated safe relative path) or role-based dashboard
```

### Search Suggestions

```
User focuses search bar → lazy fetch /api/search/suggestions (once)
        ↓
User types → fetch /api/search/suggestions?q=term (ILIKE filter, limit 20)
        ↓
Client filters the returned list (recent / trending / products groups)
```

---

## PostgreSQL Database Schema

18 tables across 6 schema files.

### Auth (`auth-schema.ts`, managed by Better Auth)
`user` (id, email, name, image, role `["user" | "admin"]`, emailVerified, ...), `session`, `account`, `verification`.

### Product domain (`product-schema.ts`)
| Table             | Key columns                                                                          |
| ----------------- | ------------------------------------------------------------------------------------ |
| `category`        | id, name, slug (unique), description, image, parentId, sortOrder, isActive, showOnHome |
| `brand`           | id, name, slug (unique), description, logo, website, isActive, showOnHome            |
| `product`         | id, name, slug (unique), currency, brandId (FK), isActive, isFeatured, tags (text[])  |
| `productVariant`  | id, productId (FK), name, sku (unique), price (numeric), salePrice, weight, stockQuantity, isActive, attributes (jsonb) |
| `productImage`    | id, productId (FK), variantId (FK, composite), url, alt, sortOrder, isPrimary        |
| `productCategory` | productId (FK), categoryId (FK) — junction (supports parent/child categories)        |

**Pricing model: variant-first.** All sellable fields (price, salePrice, stockQuantity, weight, description) live on `productVariant`. `product` holds only currency + metadata. `productImage` has a composite FK `(variantId, productId)` → `productVariant(id, productId)` with `ON DELETE CASCADE`. Search uses a `pg_trgm` GIN index on `product.name` for performant `ILIKE`.

### Cart / Order domain (`cart-order-schema.ts`)
| Table       | Key columns                                                                                  |
| ----------- | -------------------------------------------------------------------------------------------- |
| `cart`      | id, userId (FK, unique per user), createdAt                                                  |
| `cartItem`  | id, cartId (FK), productId (FK), variantId (FK, nullable), quantity — unique (cartId, productId, variantId) |
| `order`     | id, userId (FK), status, totalAmount, shippingAddress, billingAddress, paymentMethod, paymentStatus, notes |
| `orderItem` | id, orderId (FK), productId (FK, onDelete restrict), variantId, productName, variantName, quantity, unitPrice, totalPrice |

`orderItem.productId` uses `onDelete: "restrict"` — orders are never orphaned by product deletion.

### Wishlist (`wishlist-schema.ts`)
`wishlistItem` (id, userId (FK), productId (FK)) — unique (userId, productId).

### Reviews (`review-schema.ts`)
`review` (id, productId (FK, onDelete cascade), authorName, rating (int 1-5), title, body, createdAt) — indexes on productId, rating.

### Hero carousel (`hero-carousel-schema.ts`)
`heroCarousel` (id, isActive), `heroCarouselSlide` (id, carouselId (FK), title, subtitle, image, ctaText, ctaUrl, sortOrder, isActive).

---

## Key Patterns

### Better Auth Configuration
- Server: `lib/auth.ts` — `nextCookies()` plugin **must be last** in the `plugins` array.
- Client: `lib/auth-client.ts` — `useSession()` hook for session state.
- `emailOTP` plugin: `sendVerificationOnSignUp: true`, `overrideDefaultEmailVerification: true`, Nodemailer callback in `lib/email.ts`.
- `rateLimit: { enabled: true }` — production-only, memory storage.
- Custom `role` field on `user` (`"user" | "admin"`).

### Server Action Contract
- `"use server"` at top of each file in `actions/`.
- Admin mutations call `requireAdmin()` (session user role check) first.
- Every action returns `{ success: boolean, message?: string, ...data }` — never throws.
- Zod `safeParse` before any DB write; failures return `{ success: false, message: formatZodError(error) }`.
- After mutation: `revalidatePath(...)` + `revalidateTag(...)`.

### Cached Read Queries
- All reads in `db/query/` use `"use cache"` with `cacheLife(...)` + `cacheTag(...)`.
- Products/categories/brands/reviews share cache tags (`"products"`, `"categories"`, `"brands"`, `"reviews"`); admin mutations call `revalidateTag` to invalidate.

### Variant-Aware Stock Decrement (`placeOrder`)
- Inside `db.transaction`, each variant row is locked with `.for("update")` before decrement.
- Decrement is a conditional `UPDATE ... SET stockQuantity = stockQuantity - q WHERE id = $1 AND stockQuantity >= q`.
- `rowCount === 0` (or insufficient stock) throws → transaction rolls back; no oversell under READ COMMITTED.

### Route Protection (`proxy.ts`)
- Next.js 16 `proxy` export (replaces `middleware.ts`).
- Matches `/admin/:path*`, `/user/:path*`, `/login`, `/signup`, `/verify-email`.
- Unauthenticated on protected route → `/login?redirectTo=<pathname>`.
- Authenticated on auth route → honor `redirectTo`, else referer, else role-based dashboard.
- Wrong role → redirect to own dashboard.

### Navigation Data Sharing
- `buildNavItems(nodes)` lives in `lib/navigation-data.ts`; imported by both `header.tsx` and `mobile-nav.tsx` — never duplicated.

### Image Upload & Cleanup (`lib/upload.ts`)
- Upload writes file, then DB write; on failure the file is deleted (cleanup-after-write ordering).
- `deleteImageFile` resolves `..` and bounds-checks against `public/upload/` (path-traversal protection).
- Shared images checked with `deleteImageIfUnused` before deletion.

### Search UX
- `search-bar.tsx` uses `cmdk`. Suggestions are lazy-loaded on first focus, re-fetched per keystroke with `?q=`.
- Server route filters via `ILIKE` on the `pg_trgm` GIN-indexed `product.name`.

---

## Invariants

Rules the AI agent must never violate:

- Components contain no DB logic. Server Components fetch via `db/query/*`; Client Components receive data as props.
- Server Actions never contain raw SQL-injection-prone string interpolation — use Drizzle parameterized builders.
- All admin Server Actions call `requireAdmin()` and return `{ success, message }` — never throw.
- `nextCookies()` must be the **last** plugin in `lib/auth.ts`.
- All InsForge-equivalent writes use the Drizzle `db` client — never the browser.
- No hardcoded hex values or raw Tailwind color classes in components — use theme tokens (`text-foreground`, `bg-card`, etc.) from ui-tokens.md.
- Stock decrement must be atomic and race-safe: row-lock + conditional `UPDATE` inside `db.transaction`; always roll back on insufficient stock.
- Every filter change goes through a URL search param (server-side filtering) — never client-side filter an already-fetched list.
- `redirectTo` params must be validated as safe relative paths (`startsWith("/") && !startsWith("//")`); never redirect to absolute or protocol-relative URLs.
- Cart mutations verify cart ownership (`cart.userId`) before write; unique `(cartId, productId, variantId)` prevents duplicate lines.
- Image deletion happens after a successful DB write, and is bounded to `public/upload/` (path-traversal protection).
- File paths in uploads never leak outside `public/upload/`.
- All product search uses `pg_trgm` GIN index (`ILIKE`); Adzuna-style external filters do not apply (unused here).
- Review filtering uses `AVG(rating)`; products with no reviews always pass rating filters (subquery guarded by `NOT EXISTS`).
- Comments only explain "why", never "what". No `any` in TypeScript. No default exports for components.
