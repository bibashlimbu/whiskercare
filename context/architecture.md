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
│   │   ├── orders/[id]/confirmation/page.tsx  → Order confirmation
│   │   └── consult-vet/                        → Services booking flow (PPR, Suspense-wrapped)
│   │       ├── page.tsx                        → Service list grouped by deliveryMode
│   │       ├── book/[serviceId]/page.tsx       → Provider picker + day-grouped open slots
│   │       ├── book/[serviceId]/[slotId]/page.tsx → Details/confirm form
│   │       ├── confirmation/[bookingId]/page.tsx     → Booking summary; re-pay when pending_payment
│   │       └── payment/[transactionRef]/page.tsx     → Simulated payment step
│   │   └── bookings/                          → Customer self-service
│   │       ├── manage/[token]/page.tsx        → Manage booking by token (detail + cancel)
│   │       └── find/page.tsx                  → Find booking by email + reference code
│   ├── (auth)/
│   │   ├── login/page.tsx                      → Login (redirectTo-aware, Suspense-wrapped)
│   │   ├── signup/page.tsx                     → Signup (Zod + PasswordStrength + email check)
│   │   └── verify-email/page.tsx               → OTP code input page
│   ├── admin/                                  → Admin panel (protected)
│   │   ├── layout.tsx                          → Sidebar + header (NavUser on right end)
│   │   ├── dashboard/page.tsx                  → Placeholder
│   │   ├── products/page.tsx                   → Product CRUD workspace (split view)
│   │   ├── categories/page.tsx                 → Category CRUD workspace (split view)
│   │   ├── brands/page.tsx                     → Brand CRUD workspace (split view)
│   │   ├── hero-section/page.tsx               → Hero carousel CRUD workspace
│   │   ├── services/page.tsx                   → Service + provider + availability CRUD workspace
│   │   ├── providers/page.tsx                  → Provider workspace (slots, blackouts, overrides)
│   │   ├── bookings/page.tsx                   → Admin bookings dashboard (filters + pagination)
│   │   ├── marketing/page.tsx                  → Promotional email compose + send history
│   │   ├── orders/
│   │   │   ├── page.tsx                        → Admin orders dashboard (filters, detail modal, actions)
│   │   │   └── reports/page.tsx                → Orders reporting (summary cards, top products, payment mode)
│   │   └── landing-sections/                   → Homepage section manager
│   ├── user/                                   → User dashboard (protected)
│   │   ├── layout.tsx                          → Reuses admin sidebar
│   │   ├── dashboard/page.tsx
│   │   ├── dashboard/orders/page.tsx           → Order history
│   │   └── wishlist/page.tsx                   → Wishlist page
│   └── api/
│       ├── auth/[...all]/route.ts              → Better Auth handler
│       ├── search/suggestions/route.ts         → Product name suggestions (q-filtered ILIKE)
│       ├── bookings/esewa/callback/route.ts    → eSewa async callback → handleEsewaBookingCallback
│       ├── orders/esewa/callback/route.ts      → eSewa async callback → handleEsewaOrderCallback
│       └── cron/                               → Automated jobs (slot generation, reminder emails)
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
│   │   └── checkout-form.tsx / buy-now-checkout-form.tsx → Checkout mutations
│   ├── shared/                                   → Shared components (address-form, address-picker, district-select)
│   ├── admin/                                  → Admin UI (sidebar, workspaces, editors)
│   └── homepage/                               → Hero / category / brand sections
├── actions/                                    → Server Actions (UI mutations)
│   ├── products.ts / category.ts / brands.ts / hero-carousel.ts → Admin CRUD
│   ├── cart.ts / orders.ts / wishlist.ts       → Storefront mutations
│   ├── sign-in.ts / check-email.ts / upload.ts → Auth + media
│   ├── shipping.ts / addresses.ts / bookings.ts / navigation.ts → Domain mutations
│   ├── hot-picks.ts / landing-sections.ts / recently-viewed.ts
│   └── promotional-email.ts                    → Marketing: send + history + preview
├── db/
│   ├── index.ts                               → Drizzle client (pg)
│   ├── schema/                                → Table definitions (auth, product, cart-order, wishlist, review, hero-carousel, navigation, hot-pick, landing-section, recently-viewed, services, shipping-zone, address)
│   ├── query/                                 → Cached read queries (products, categories, brands, orders, wishlist, hero-carousel, cart, shipping, reports)
│   ├── seed/                                  → Seed scripts (admin, category, product, review, nav-item)
│   └── drizzle/                               → Migrations
├── lib/
│   ├── auth.ts                                → Better Auth server config
│   ├── auth-client.ts                         → Better Auth client
│   ├── email.ts                               → Nodemailer transporter (sendEmail with text + html)
│   ├── email/promotional.ts                   → Core sendPromotionalEmailToOptedInUsers()
│   ├── upload.ts                              → Image upload + path-traversal-safe deletion
│   ├── navigation-data.ts                     → DELETED (replaced by db/query/navigation.ts)
│   ├── cart-cookie.ts                         → httpOnly guest session cookie utilities
│   ├── wishlist.ts                            → Guest wishlist helpers
│   ├── product-reviews-data.ts                → Static mock reviews (legacy; superseded by review table)
│   ├── shipping/districts.ts                  → 77 Nepal districts — single source of truth
│   ├── addresses/field-sets.ts                → Country config, field definitions, Zod schema generator
│   ├── orders/order-number.ts                 → WCH-YYYY-XXXXXXXX order number generator
│   ├── orders/format.ts                       → formatOrderPaymentMode helper
│   ├── payments/gateway.ts                    → PaymentGateway interface
│   ├── payments/esewa-gateway.ts              → EsewaGateway implementation
│   ├── payments/get-gateway.ts                → getActivePaymentGateway()
│   ├── bookings/format.ts                     → formatPaymentMethod helper
│   ├── format-currency.ts                     → formatCurrency(amount, currency) helper
│   ├── auth-plugins/cart-merge.ts             → Better Auth guest→user cart merge plugin
│   └── services/                              → Slot generation, reminders, booking tokens
├── validation/                                → Zod schemas (product, category, brand, hero-carousel, auth, orders, cart, shipping, navigation, landing-section, hot-pick)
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
| `components/` | UI only. No direct DB calls. Client components receive data as props from Server Components. Shared components in `components/shared/`. |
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

### Services Booking & Payment

```
Customer: /consult-vet → pick service (grouped by deliveryMode)
         ↓
/consult-vet/book/[serviceId] → pick provider → pick open slot (day-grouped)
         ↓
/consult-vet/book/[serviceId]/[slotId] → BookingDetailsForm (guest OR logged-in)
         ↓
initiateBooking Server Action (resolves ownership server-side; NEVER trust client userId)
         ↓
  pay_later → status "confirmed" immediately + confirmation email
  upfront / both→Pay now → creates paymentTransaction + gateway initiatePayment
         ↓
  Atomic conditional slot claim: UPDATE bookingSlot SET isBooked=true
    WHERE id=$1 AND isBooked=false AND isBlocked=false RETURNING   ← loser fails (SLOT_UNAVAILABLE)
         ↓
  Simulated eSewa mode → /consult-vet/payment/[transactionRef] (or real eSewa redirect)
         ↓
  handleEsewaBookingCallback(SUCCESS) → booking "confirmed" + email; (FAIL/CANCEL) → release slot + "cancelled"
         ↓
  /consult-vet/confirmation/[bookingId] → summary; re-enter payment when pending_payment
```

Admin bookings (`/admin/bookings`): `getBookingsForAdmin` (server-side SQL filters + `desc(createdAt)` + limit/offset) → `bookings-workspace` (filters, icon actions, `ConfirmDeleteDialog`, `Pagination`). Cancel releases the slot + best-effort refund → `pending_manual` on refund failure. Delete blocked when `paymentStatus === "success"`.

### Scheduled Slot Generation (Automated)

```
GitHub Actions cron (daily 00:17 UTC)
    ↓  GET /api/cron/generate-slots  (Authorization: Bearer CRON_SECRET)
    ↓
generateSlotsForAllProviders(daysAhead=30)
    ↓  per-provider try/catch isolation
    ↓  bookingSlot.insert(...).onConflictDoNothing()  (idempotent)
    ↓
recordSlotGenerationRun(successCount, failureCount, details) → slot_generation_run row
    ↓
/admin/providers page fetches getLatestSlotGenerationRun() → status line in ProvidersWorkspace
```

---

## PostgreSQL Database Schema

~47 tables across `auth-schema`, `product-schema`, `cart-order-schema`, `wishlist-schema`, `review-schema`, `hero-carousel-schema`, `navigation-schema`, `hot-pick-schema`, `landing-section-schema`, `recently-viewed-schema`, `services-schema` (booking domain), `shipping-zone-schema`, `address-schema`, `user-preferences-schema`, and `promotional-email-schema`.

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
| Table            | Key columns                                                                                  |
| ---------------- | -------------------------------------------------------------------------------------------- |
| `cart`           | id, userId (FK, nullable), guestSessionId (nullable), CHECK constraint exactly one identity, partial unique on userId, createdAt |
| `cartItem`       | id, cartId (FK), productId (FK), variantId (FK, nullable), quantity — unique (cartId, productId, variantId) |
| `order`          | id, userId (FK set null, nullable), orderNumber (unique), guestName/guestEmail/guestPhone (nullable), status (`pending_payment`/`confirmed`/`shipped`/`cancelled`/`completed`), subtotal, totalAmount, shippingCost, shippingAddress (text snapshot), paymentMode (`upfront`/`pay_on_delivery`), transactionRef, sourceCartId, refundStatus, trackingNumber, carrierName, shippedAt, notes |
| `orderItem`      | id, orderId (FK), productId (FK, onDelete restrict), variantId, productName, variantName, quantity, unitPrice, totalPrice |
| `orderPayment`   | id, gateway (`esewa`), transactionRef (unique), orderId (FK restrict), status (`pending`/`success`/`failed`/`cancelled`), amount, currency, gatewayMetadata (jsonb) |
| `orderNote`      | id, orderId (FK cascade), authorId (FK set null), authorNameSnapshot, note, createdAt |

`orderItem.productId` uses `onDelete: "restrict"` — orders are never orphaned by product deletion.
`order.shippingCost` is computed at order time from `shipping_zone` + `shipping_settings` tables. `order.totalAmount = subtotal + shippingCost`.

### Shipping (`shipping-zone-schema.ts`)
| Table              | Key columns |
| ------------------ | ----------- |
| `shippingZone`     | id, name, districts (text[]), rate (numeric 10,2), isActive, createdAt, updatedAt. GIN index on districts for array containment lookups. |
| `shippingSettings` | id (singleton), defaultRate (numeric 10,2), isActive, createdAt, updatedAt. Partial unique index enforces single active row. |

Shipping cost is computed at order time: `getShippingCostForDistrict(district)` checks zones via `districts @> ARRAY[district]` (GIN), falls back to `shippingSettings.defaultRate`. Admin UI at `/admin/shipping` manages zones + default rate with server-side pagination. District list (77 Nepal districts) in `lib/shipping/districts.ts`.

### Address (`address-schema.ts`)
| Table     | Key columns |
| --------- | ----------- |
| `address` | id, userId (FK → user, cascade), label (nullable), fields (jsonb — stores field values per country config), isDefault, createdAt, updatedAt. Indexed on userId. |

Address fields are driven by `ADDRESS_FIELD_SETS[STORE_COUNTRY]` in `lib/addresses/field-sets.ts`. For Nepal (`NP`): fullName, phone, email, streetAddress, city, district, state (Province), pinCode, notes. District is inside the `fields` jsonb blob — no standalone column. `DistrictSelect` component (Popover + Command) provides searchable select for district values, sourcing from `NEPAL_DISTRICTS` in `lib/shipping/districts.ts`.

### Promotional Email (`promotional-email-schema.ts`)
| Table | Key columns |
| ----- | ----------- |
| `promotionalEmailLog` | id (PK), subject, body, sentByUserId (FK → user.id, SET NULL), totalRecipients, successCount, failureCount, sentAt |

The core sending function `sendPromotionalEmailToOptedInUsers()` in `lib/email/promotional.ts` queries opted-in users via `user_preferences.promotionalEmailsOptIn`, sends sequentially with per-recipient try/catch isolation, and logs results.

### Wishlist (`wishlist-schema.ts`)
`wishlistItem` (id, userId (FK), productId (FK)) — unique (userId, productId).

### Reviews (`review-schema.ts`)
`review` (id, productId (FK, onDelete cascade), authorName, rating (int 1-5), title, body, createdAt) — indexes on productId, rating.

### Hero carousel (`hero-carousel-schema.ts`)
`heroCarousel` (id, isActive), `heroCarouselSlide` (id, carouselId (FK), title, subtitle, image, ctaText, ctaUrl, sortOrder, isActive).

### Services & Booking domain (`services-schema.ts`)
| Table | Key columns |
| ----- | ----------- |
| `service` | id, name, description, durationMinutes, price (numeric), deliveryMode (`"in_person" \| "video" \| "phone"`), paymentMode (`"upfront" \| "pay_later" \| "both"`), isActive, sortOrder |
| `provider` | id, name, bio, photoUrl, isActive |
| `providerService` | providerId (FK), serviceId (FK) — junction (makes a service bookable by a provider) |
| `availabilityTemplate` | id, providerId (FK), dayOfWeek (0–6), startTime, endTime, slotDurationMinutes, validFrom/validUntil (text `YYYY-MM-DD`, nullable), isActive |
| `availabilityOverride` | id, providerId (FK), date (`YYYY-MM-DD`), startTime, endTime, slotDurationMinutes, isActive, note — one-off schedule overrides |
| `providerBlackout` | id, providerId (FK), startDate/endDate (text `YYYY-MM-DD`), reason |
| `bookingSlot` | id, providerId (FK), startsAt/endsAt (naive timestamp), isBlocked, isBooked; unique `(providerId, startsAt)` for idempotent generation; indexes |
| `booking` | id, slotId (FK restrict), serviceId (FK restrict), providerId (FK restrict), userId (FK set null), guestName/guestEmail/guestPhone (nullable), petName, notes, paymentModeChoice (`"upfront" \| "pay_later"`, nullable — the customer's actual choice when service is `both`), manageToken (unique, NOT NULL), confirmationCode (NOT NULL, indexed), status (`"pending_payment" \| "confirmed" \| "cancelled" \| "completed"`), refundStatus (`"not_applicable" \| "pending_manual" \| "processed" \| "failed"`), transactionRef (text), createdAt/updatedAt |
| `paymentTransaction` | id, gateway (`"esewa"`), transactionRef (text, unique), bookingId (FK restrict), status (`"pending" \| "success" \| "failed" \| "cancelled"`), amount (text), currency, gatewayMetadata (jsonb) |

**Conventions:** text IDs (`text("id").primaryKey()` + `randomUUID()`), `numeric(10,2)` pricing, plain `text` enums via `$type<>()`, naive `timestamp()` (no `withTimezone`), `onDelete` cascade, FK `restrict`/`set null` on booking references.

**Slot generation** (`lib/services/generate-slots.ts`): 30-day look-ahead in server-local time; slices each day's availability window into `slotDurationMinutes` slots; `onConflictDoNothing` for idempotency; marks slots overlapping blackout ranges as `isBlocked`. Lazy hold expiry (`expireAbandonedHolds`, 15 min) releases abandoned upfront holds at read time (no scheduler exists). Availability reads (`getOpenSlots`, `getOpenSlotsForBooking`) exclude slots within `MIN_BOOKING_LEAD_MINUTES = 30` of now via `gt(startsAt, earliestBookable)`.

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
- `getPublicNavigation()` in `db/query/navigation.ts` returns `PublicNavItem[]` from the DB-backed `nav_item` table. Both `header.tsx` and `mobile-nav.tsx` consume this type — never duplicated.
- `getAdminNavigation()` returns the same shape plus raw fields for the admin editor. Admin CRUD lives in `actions/navigation.ts`.
- `lib/navigation-data.ts` was deleted — replaced entirely by the DB-backed system.

### Image Upload & Cleanup (`lib/upload.ts`)
- Upload writes file, then DB write; on failure the file is deleted (cleanup-after-write ordering).
- `deleteImageFile` resolves `..` and bounds-checks against `public/upload/` (path-traversal protection).
- Shared images checked with `deleteImageIfUnused` before deletion.

### Search UX
- `search-bar.tsx` uses `cmdk`. Suggestions are lazy-loaded on first focus, re-fetched per keystroke with `?q=`.
- Server route filters via `ILIKE` on the `pg_trgm` GIN-indexed `product.name`.

### Payment Gateway Seam
- `lib/payments/gateway.ts` — `PaymentGateway` interface: `initiatePayment` / `verifyPayment` / `refundPayment`; `InitiatePaymentResult` union with `mode: "redirect" | "client_secret"`.
- `lib/payments/esewa-gateway.ts` — `EsewaGateway` implements the interface. `refundPayment` is a **stub** (always `{ success: false }`) — non-success refunds surface as `pending_manual` for manual resolution.
- `lib/payments/get-gateway.ts` — `getActivePaymentGateway()` reads `PAYMENT_GATEWAY` env (`"esewa"` default).
- Currently runs in **simulated mode**: empty `ESEWA_MERCHANT_CODE`/`ESEWA_SECRET_KEY` → credential-less flow that redirects to `/orders/payment/[transactionRef]` and is completed by `handleEsewaOrderCallback`. Real eSewa integration is a future stage (Stripe/order-checkout refactor deferred).
- `booking.transactionRef` is plain text (no FK) — matches the existing no-`transaction`-table reality.

### Shipping Zones & District Selection
- **Zone lookup**: `getShippingCostForDistrict(district)` uses GIN `@>` array containment on `shipping_zone.districts` text[], falls back to `shipping_settings.defaultRate`.
- **District source of truth**: `lib/shipping/districts.ts` — 77 Nepal districts, alphabetically sorted. Shared by admin zone picker and `DistrictSelect` component.
- **`DistrictSelect`** (`components/shared/district-select.tsx`): Popover + Command combobox sourcing `NEPAL_DISTRICTS`. Client-side filtering only (77 items). Used in both checkout address form and account-page address form.
- **Order shipping cost**: `order.shippingCost` stored as `numeric(10,2).notNull()` — always computed at order time via `getShippingCostForDistrict`. `order.totalAmount = subtotal + shippingCost`.
- **Admin shipping page** (`app/admin/shipping/page.tsx`): Server Component with server-side pagination (same pattern as bookings). Table layout with zone name, districts, rate, status toggle, edit/delete actions.

### Role-Based Avatar Dropdown
- `UserAvatarMenu` in `components/root/layout/header.tsx` accepts `role` prop.
- Admin users see: Manage Account, Dashboard, Orders, Bookings, Products, Settings.
- Regular users see: Manage Account, My Orders, My Wishlist, My Reviews.
- Every item has a leading lucide icon. Role read from `session.user` via `(session.user as Record<string, unknown>).role` (Better Auth `additionalFields` not exposed in TS types).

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
