# Order Management — Stage 1: Admin Order Dashboard

## Goal
Add `/admin/orders`: a read/visibility-only admin dashboard for **product orders**, mirroring the existing `/admin/bookings` dashboard exactly (same filter bar, table, detail modal, badges, and `pending_manual` refund surfacing). No status-change actions (those are Stage 2+).

---

## Reference patterns (verified, must mirror exactly)

### Files to mirror
- List route: `app/admin/bookings/page.tsx` (Server Component, async `searchParams`, `Suspense`, `Promise.all` of query + dropdown data, passes to client workspace).
- List/UI/modal: `components/admin/bookings/bookings-workspace.tsx` (`"use client"`, raw `<table>`, URL-driven filters via `router.push`, `<Pagination>`, status/refund badge maps, `<Dialog>` detail modal, `DetailRow` helper, `pendingManualCount` banner).
- Query shape: `db/query/bookings.ts` → `getBookingsForAdmin` (conditions array AND-combined, `count(distinct id)`, `orderBy(desc(createdAt))`, `limit/offset` pagination, no caching).

### Auth (already covers `/admin/orders` — no new guard needed)
- `app/admin/layout.tsx:9-13` — `AdminAuthGuard` redirects non-admins to `/user/dashboard`. Applies to ALL `/admin/*` because `/admin/orders` is under this layout.
- `proxy.ts:47-49` + matcher `:59` — middleware redirects non-admins away from `/admin/*`.
- The two layers above satisfy edge case #5 at the route level. Query fns live in `db/query/orders.ts` (server-only, never route-exposed) so they inherit page auth.
- **Action-layer guard** (`requireAdmin()` in `actions/bookings.ts:461`) applies only to mutations — not needed in Stage 1 (read-only), but the pattern is documented for Stage 2.

### Schema (verified in `db/schema/cart-order-schema.ts`)
- `order` columns: `id`, `orderNumber` (unique), `userId` (FK→user, nullable/guest), `guestName`, `guestEmail`, `guestPhone`, `status` (`pending_payment|confirmed|cancelled|completed`), `subtotal`, `totalAmount` (numeric→string), `shippingAddress`, `billingAddress`, `paymentMode` (`upfront|pay_on_delivery`), `sourceCartId`, `transactionRef`, `refundStatus` (`not_applicable|pending_manual|processed|failed`), `notes`, `createdAt`, `updatedAt`.
- `orderItem` (snapshot — the key correctness point): `id`, `orderId`, `productId`, `variantId`, `productName` (denormalized), `variantName`, `quantity`, `unitPrice`, `totalPrice`. These are snapshotted at order time, NOT live joins.
- `orderPayment`: `orderId`, `gateway`, `transactionRef`, `status`, `amount`, `currency` (for optional transaction detail display).
- `user`: `id`, `name`, `email` (for account-customer resolution).

---

## Deliverables

### 1. Query layer — `db/query/orders.ts` (no caching, mirror `getBookingsForAdmin`)

**`AdminOrderRow` type** (mirror `AdminBookingRow`):
order id, orderNumber, userId, guestName, guestEmail, guestPhone, status, paymentMode, transactionRef, refundStatus, subtotal, totalAmount, shippingAddress, createdAt, customerName (coalesce guestName/user.name), customerEmail (coalesce guestEmail/user.email), customerType (`"guest"|"account"`), itemCount (subquery/second query).

**`getOrdersForAdmin({ status?, paymentMode?, dateFrom?, dateTo?, search?, page=1, pageSize=10 })`**
- Build `conditions` array, then `and(...conditions)`:
  - `status` → `eq(order.status, status)`
  - `paymentMode` → `eq(order.paymentMode, paymentMode)`
  - `dateFrom` → `gte(order.createdAt, new Date(dateFrom + "T00:00:00"))`
  - `dateTo` → `lte(order.createdAt, new Date(dateTo + "T23:59:59.999"))`
  - `search` (partial) → `or(ilike(order.orderNumber, %q%), ilike(order.guestName, %q%), ilike(order.guestEmail, %q%), ilike(user.name, %q%), ilike(user.email, %q%))` with `q = search.trim()`. (bookings has no search; this is the task-required addition, using Postgres `ilike`, parameterized by Drizzle = injection-safe.)
- Count via `count(distinct order.id)`; `totalPages`, `safePage`, `offset` (mirror lines 85-94).
- Select with `leftJoin(user, eq(order.userId, user.id))`, `orderBy(desc(order.createdAt))`, `limit/offset`.
- `customerName = order.guestName ?? user.name ?? "—"`, `customerType = order.userId ? "account" : "guest"`.
- itemCount: compute via a second `db.select({count}).from(orderItem).where(eq(orderItem.orderId, id))` per row, OR a grouped subquery. Use the per-row approach (simplest, matches the bookings per-row style) — page size is 10 so it's cheap.
- Return `{ orders: AdminOrderRow[], total, totalPages, page: safePage, pageSize }`.

**`getOrderDetailForAdmin(orderId)`**
- `leftJoin(user)` like `findOrderByNumberAndEmail`, fetch the order row.
- Fetch `orderItem` rows for that order (snapshot fields, no product join) → `items`.
- Optionally `leftJoin(orderPayment)` to surface `transactionRef`/gateway (the order's own `transactionRef` column already exists, so JOIN is optional; use order-level `transactionRef` + one payment row for gateway/status).
- Return `AdminOrderDetail = AdminOrderRow & { items: OrderItemSnapshot[], payments?: ... }` or `null`.
- **Edge case #2 (snapshot):** detail reads `orderItem.productName/unitPrice/totalPrice` directly — changing a live product's price does NOT affect this, by construction.

### 2. List page — `app/admin/orders/page.tsx` (mirror `app/admin/bookings/page.tsx`)
- Server Component, `searchParams: Promise<...>`.
- Parse `status`, `paymentMode`, `dateFrom`, `dateTo`, `search`, `page` from `searchParams`.
- `await Promise.all([ getOrdersForAdmin({...}), ])` (no providers needed; drop `getProviders`).
- Wrap in `<Suspense fallback={...}>`.
- Render `<OrdersWorkspace orders={result.orders} filters={{...}} page={result.page} totalPages={result.totalPages} />`.

### 3. Workspace — `components/admin/orders/orders-workspace.tsx` (mirror `bookings-workspace.tsx`, strips mutation UI)
- `"use client"`, imports: `useState`, `useRouter`, `Badge`, `Input`, `Select`, `Button`, `Pagination`, `Dialog` set, `lucide` `EyeIcon`, `XIcon`.
- Local maps (identical shape to bookings): `STATUS_LABELS`, `STATUS_VARIANT`, `REFUND_VARIANT`, plus `PAYMENT_MODE_LABELS` (`upfront → "Pay online (eSewa)"`, `pay_on_delivery → "Pay on delivery"`).
- **Filters bar** (mirror lines 202-279): status `<Select>` (All + 4 statuses), **payment mode `<Select>`** (All / upfront / pay_on_delivery), two `<Input type="date">` (From/To), **"Today" preset button** (mirror `handleToday`), **Clear button** when any filter active, **+ search `<Input>`** (placeholder "Search order #, name or email", mirror URL-driven `updateFilters({ search })`).
- `updateFilters` / `goToPage` / `handleToday` / `handleClear` mirror bookings exactly (URL-driven via `router.push`, `page` reset to 1 on filter change).
- **Pending-manual banner** (mirror lines 193-200): `pendingManualCount = orders.filter(r => r.refundStatus === "pending_manual").length`; render destructive banner "N order(s) need manual refund follow-up".
- **"Stuck pending" banner** (new, read-only, edge case #4 optional): `stuckPendingCount = orders.filter(r => r.status === "pending_payment" && Date.now() - r.createdAt > 24h).length`; render a muted/secondary banner "N orders have been awaiting payment for over 24h (possible abandoned/failed payment)." No cleanup logic.
- **Table** (mirror lines 285-444): columns **Order #, Date, Customer (+ Guest/Account badge), Items, Total, Status, Payment (mode + refund badge), Actions(eye only)**. `formatPaymentMethod` replaced by `PAYMENT_MODE_LABELS[paymentMode]` (orders have no `paymentModeChoice`). Refund badge shown only when `refundStatus !== "not_applicable"` (mirror lines 356-367).
- **Detail Dialog** (mirror lines 450-550): opens on eye icon. `DialogTitle` "Order Details", `DialogDescription` = order id/number. `DetailRow`s: Order #, Date, Customer (name + type), Customer Email, Customer Phone, Status, Payment Mode, Transaction Ref (if present), Refund Status (mapped), Shipping Address (whitespace-pre-line), and an **Items list** (each: productName, variantName, `Qty × unitPrice = totalPrice` via `formatCurrency`, mirroring the customer `OrderDetailView` item layout). **No action buttons** (Stage 1 read-only) — footer only has a Close button.
- `DetailRow` helper copied verbatim (lines 655-661).

### 4. Helper — `lib/orders/format.ts` (mirror `lib/bookings/format.ts`)
`formatOrderPaymentMode(mode: "upfront" | "pay_on_delivery" | undefined): string` → "Pay online (eSewa)" / "Pay on delivery" / "—".

### 5. Sidebar nav — `constants/index.ts`
Add to the `booking` group (or a new logical grouping) an **"Orders"** item: `{ title: "Orders", url: "/admin/orders", icon: PackageIcon }` placed right after the "Bookings" entry (line 74-77). Reuses existing `PackageIcon` import (already imported at line 2).

---

## Edge cases — explicit tracing
1. **Filter combination (AND):** all 5 filters pushed into the same `conditions` array → `and(...conditions)`. Verified identical to bookings' single-array approach; no filter silently overrides another.
2. **Snapshot data:** detail reads `orderItem.productName/unitPrice/totalPrice` (denormalized columns), never joins live `product`. Changing a product's price post-order cannot change what admin sees. Will verify manually.
3. **Guest vs account:** `customerType = userId ? "account" : "guest"`; badge `outline`/"Guest" vs `secondary`/"Account" (mirror bookings lines 333-344). Both display in list + detail.
4. **`pending_manual` surfaced prominently:** destructive top banner + inline destructive refund badge + detail dialog row. Not buried in a column.
5. **Non-admin rejection:** satisfied by `app/admin/layout.tsx` guard + `proxy.ts` middleware on `/admin/*`. Query fns are server-only. Verified, no code change required for Stage 1.
6. **Search partial matches:** `ilike` with `%q%` on orderNumber, guestName, guestEmail, user.name, user.email — supports partial order # and partial email, case-insensitive.

---

## Manual test checklist (before marking complete)
- [ ] Filter by status + payment mode + date range together → correct AND results.
- [ ] Search by partial order number → matches.
- [ ] Search by partial customer email → matches.
- [ ] View a guest order detail → badge "Guest", guest name/email shown, items show snapshot prices.
- [ ] View an authenticated user's order detail → badge "Account", linked user name/email shown.
- [ ] Place an order, change the product's live price, reopen admin detail → still shows original snapshotted price.
- [ ] `pending_manual` order shows in the destructive banner + inline badge.
- [ ] Logged-in non-admin hitting `/admin/orders` → redirected (middleware + layout guard).
- [ ] `tsc --noEmit` + `npm run lint` clean (no new errors; pre-existing warnings acceptable).

## Out of scope (documented for later stages)
Status-change actions (mark confirmed/completed/cancel), customer notification emails, internal admin notes, reporting/analytics — all Stage 2+.
