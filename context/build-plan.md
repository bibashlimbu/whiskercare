# Build Plan — WhiskerCare Hub

> Priority-ordered feature roadmap based on current gaps, user-facing value, and architectural dependencies.

## P0 — Services Booking System (Consult Vet + Grooming)

**Why:** "Consult Vet" and "Grooming" are top-level nav items that link to non-existent pages. This is the #1 gap in the project-overview core purpose.

### Scope
- **DB schema**: `services-schema.ts` — `service` table (id, name, slug, description, image, duration, price, isActive, sortOrder, category enum: ["vet-consultation", "grooming"]), `service_slot` table (id, serviceId, date, time, isBooked)
- **Query layer**: `db/query/services.ts` — `getServices()`, `getServiceBySlug()`, `getAvailableSlots()`
- **Server actions**: `actions/services.ts` — `bookService()`, `cancelBooking()`
- **Public pages**: `app/(root)/services/[slug]/page.tsx` — service detail + booking form
- **Routing**: Update `lib/navigation-data.ts` to wire "Consult Vet" and "Grooming" to real pages
- **No admin CRUD** initially — seed services via DB seed script

### Dependencies
- Schema depends on user table (FK for bookings)

## P1 — Admin Dashboard

**Why:** Currently a bare `<div>AdminDashBoardPage</div>`. Admin users have no landing page after login.

### Scope
- **Query layer**: `db/query/dashboard.ts` — aggregate stats (total products, total orders, revenue, pending orders)
- **Page**: `app/admin/dashboard/page.tsx` — stats cards, recent orders, quick actions
- **No charts** initially — simple stat cards with lucide icons

### Dependencies
- Depends on existing order/product tables (already exist)

## P2 — User Dashboard (Real Content)

**Why:** Currently a shadcn template skeleton. Users who log in see fake/empty content.

### Scope
- **Page**: `app/user/dashboard/page.tsx` — recent orders, wishlist count, account info
- **User orders page**: `app/user/dashboard/orders/page.tsx` — already exists at this path? Verify and enhance if placeholder
- **Account page**: `app/user/account/page.tsx` — name, email, password change
- **Reviews page**: `app/user/reviews/page.tsx` — user's product reviews

### Dependencies
- Order query layer already exists
- Review schema already exists

## P3 — Bug Fix: `actions/check-email.ts`

**Why:** DNS errors cause `domainHasMailServer` to fail closed (blocking valid emails). `require()` throws in ESM context.

### Scope
- Replace `require()` with ESM `import`
- Make DNS failure safe-fail (allow email rather than block)

## P4 — NavUser in Admin Sidebar

**Why:** Currently commented out. Admin users have no user info/session display in sidebar.

### Scope
- Uncomment `<NavUser>` in `AppSidebar`
- Wire `useSession()` import

## P5 — Footer

**Why:** No footer component exists — every page ends abruptly.

### Scope
- Create `components/root/footer.tsx` — brand info, nav links, social, copyright
- Add to `app/layout.tsx`

## P6 — Forgot Password

**Why:** Link exists on login page but no page or flow exists.

### Scope
- Add `forget-password` page at `app/(auth)/forgot-password/page.tsx`
- Better Auth's `emailOTP` supports `forget-password` OTP type — use existing OTP flow

## P7 — User Account Management Pages

**Why:** Header dropdown references "Manage Account", "My Reviews" — no pages exist.

### Scope
- `/user/profile` — edit name, email, avatar
- `/user/reviews` — list user's product reviews

## Blocked / Deferred

- **Facebook OAuth** — disabled button, no Facebook app credentials
- **Track Delivery** (`/track-delivery`) — undefined scope; needs order tracking integration
- **Admin Analytics** (`/admin/analytics`) — requires chart library decision
- **Dark mode** — tokens defined but app forces `light` class; no theme toggle UI

## Technical Debt (Low Priority)

- Enable React Compiler ESLint plugin (currently disabled)
- Replace `<img>` with Next.js `<Image>` where possible (pre-existing lint warnings)
- Add `ThemeProvider` for `next-themes` (sonner.tsx uses `useTheme` but no provider is mounted)
- Review unused `SELECT` before INSERT pattern (Drizzle handles `conflictTarget` natively)
