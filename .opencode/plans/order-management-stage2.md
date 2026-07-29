# Order Management — Stage 2: Status Transitions (Ship / Complete / Cancel)

## Goal
Add real admin actions to `/admin/orders` (Stage 1 read-only dashboard): **Mark Shipped**, **Mark Completed**, and **Cancel** (with stock release + refund handling mirroring the Services Booking System). Plus add the `shipped` status + shipping-tracking columns to the schema and update the customer-facing stepper.

Two business-rule decisions **confirmed with the user**:
- **Cancel is blocked once shipped.** Cancellable statuses = `pending_payment`, `confirmed` only. (A shipped order with a problem needs a separate return flow — out of scope.)
- **Completed reachable from both `confirmed` and `shipped`.** Covers COD / in-store pickup orders that skip shipping while keeping the `shipped` stage meaningful.

---

## Research-confirmed facts (verified, must mirror exactly)

### Booking cancellation core — `actions/bookings.ts`
- `performBookingCancellation` (lines 469–585): loads detail → guards `not found` / `already cancelled` / `completed` → stock/slot release + status update INSIDE `db.transaction` (guarded by `.returning()` + `throw "CONCURRENT_STATE_CHANGE"` on zero rows) → refund is OUTSIDE the txn as best-effort → `revalidatePath` inside core fn → returns `{success, message}` with distinct message when refund falls back to `pending_manual`.
- `cancelBooking` wrapper (lines 719–734): `requireAdmin()` → Zod `adminBookingIdSchema` (`z.string().min(1)`) → `formatZodError` → delegate.
- `requireAdmin()` (lines 461–467): local helper, `auth.api.getSession({ headers })` + `role !== "admin"` check.
- `markBookingCompleted` (lines 819–862): guard `status !== "confirmed"` → reject; else single-row `db.update`.

### Payment gateway — `lib/payments/`
- `getActivePaymentGateway()` (`get-gateway.ts`) → `PaymentGateway` impl.
- `refundPayment({ transactionRef, amount }): Promise<{ success: boolean }>` (`gateway.ts:26-36`).
- **CURRENT eSewa stub `refundPayment()` returns `{ success: false }`** (`esewa-gateway.ts:185-187`). So every order refund falls to `refundStatus="pending_manual"` in this env — exactly like bookings. Call identically with `order.transactionRef` + `Number(order.totalAmount)`.

### Stock lives on `productVariant.stockQuantity` ONLY
- `db/schema/product-schema.ts`: `product` has **NO** stock column; `productVariant.stockQuantity integer default 0 notNull` (line 108).
- Placement decrement (`placeOrder`, lines 169–193): loops `lineItems`, for each `variantId` does `sql\`${productVariant.stockQuantity} - ${quantity}\`` with `.for("update")` lock + `gte(...)` guard.
- **Inverse restore loop already exists** in `handleEsewaOrderCallback` (lines 426–448): loops `orderItem`, `sql\`${productVariant.stockQuantity} + ${quantity}\`` where `item.variantId`. **Reuse this exact pattern** for admin cancel.

### Current status enum (no `shipped` yet)
`db/schema/cart-order-schema.ts` order.status union = `pending_payment | confirmed | cancelled | completed`. `refundStatus` union already supports `not_applicable | pending_manual | processed | failed`. `OrderWithItems.status` (orders.ts:13) and `AdminOrderRow.status` (orders.ts:44) must also gain `"shipped"`.

---

## Deliverables

### 1. Schema + migration — `db/schema/cart-order-schema.ts`
- Extend `order.status` `$type<...>` union → add `"shipped"`.
- Add columns to `order` table (nullable):
  ```ts
  trackingNumber: text("tracking_number"),
  carrierName: text("carrier_name"),
  shippedAt: timestamp("shipped_at"),
  ```
- Generate migration: `npm run db:generate` → review SQL → `npm run db:migrate`.
  - **CAVEAT:** prior context reports `db:migrate` may hang in this env. If it hangs, apply the generated SQL via `psql` (direct SQL), consistent with prior schema-change workflow. Plan will attempt `db:generate`+`db:migrate` first, fall back to `psql -f` on the generated file.

### 2. Type unions — `db/query/orders.ts`
- Add `"shipped"` to `OrderWithItems.status` (line 13) and `AdminOrderRow.status` (line 44).
- Add tracking fields to `OrderWithItems` and `AdminOrderDetail`: `trackingNumber: string | null`, `carrierName: string | null`, `shippedAt: Date | null`. (These flow from `getOrderById`/`getOrderByNumber`/`getOrderDetailForAdmin` automatically once schema + select shape include them — see step 4.)
- `getOrderDetailForAdmin` / `getOrderByNumber` / `getOrderById`: the base `db.select()` already spreads `order` row, so the new columns come through once the type includes them. Confirm `restrict`/`onDelete` doesn't break the select.

### 3. Server actions — `actions/orders.ts` (add to `"use server"` file)
Add imports: `z` from `zod`, `formatZodError` from `@/validation`, `requireAdmin` local helper (copy from bookings).

**`requireAdmin()`** — local, identical to bookings.

**`performOrderCancellation(orderId, reason?)`** — shared core, mirrors `performBookingCancellation`:
1. Load order (use `getOrderDetailForAdmin` or a direct `db.select().from(order).where(eq(order.id, orderId)).limit(1)`).
2. Guard: `not found` → `already cancelled` (`status === "cancelled"`) → `completed` blocked → **`shipped` blocked** (per user decision: cancellable = pending_payment | confirmed).
3. Inside `db.transaction`:
   - For each `orderItem` with `variantId`: `update(productVariant).set({ stockQuantity: sql\`${...} + ${quantity}\` }).where(eq(productVariant.id, item.variantId))` (mirror placement's lock/`for("update")` + gte guard; for increment the gte guard is optional but keep `.for("update")`).
   - `update(order).set({ status: "cancelled", refundStatus: willRefund ? "pending_manual" : "not_applicable", updatedAt }).where(and(eq(order.id, orderId), eq(order.status, <current>)))`.
   - `throw "CONCURRENT_STATE_CHANGE"` if zero rows updated (serialize concurrent changes).
4. **Best-effort refund OUTSIDE txn**: `willRefund = paymentMode === "upfront" && order.transactionRef` (a captured payment exists). If `willRefund`, call `getActivePaymentGateway().refundPayment({ transactionRef: order.transactionRef, amount: Number(order.totalAmount) })`; on `success` → set `refundStatus="processed"`; on throw/false → **leave `pending_manual`**, never block.
   - `pending_payment` (no captured payment, `willRefund=false`) → skip refund entirely, `refundStatus="not_applicable"`.
5. `revalidatePath("/admin/orders")` (+ customer pages: `/orders/[id]/confirmation`, `/track-delivery`).
6. Return `{ success, message }` with distinct message when refund fell back to manual.

**`cancelOrder(orderId, reason?)`** — wrapper: `requireAdmin()` → `z.string().min(1)` parse → `performOrderCancellation`.

**`markOrderShipped(orderId, input: { trackingNumber?: string; carrierName?: string })`** — wrapper: `requireAdmin()` → Zod shape `{ trackingNumber: z.string().trim().optional().or(z.literal("")), carrierName: z.string().trim().optional().or(z.literal("")) }` (soft nudge: if trackingNumber provided, carrierName recommended — note in a comment that it's UX-only, not hardened). Guard: `status !== "confirmed"` → reject (`"Cannot ship a <status> order"`). `db.update(order).set({ status: "shipped", shippedAt: new Date(), trackingNumber: input.trackingNumber || null, carrierName: input.carrierName || null }).where(eq(order.id, orderId))`. `revalidatePath("/admin/orders")`.

**`markOrderCompleted(orderId)`** — wrapper: `requireAdmin()` → Zod id parse → load → guard `status !== "confirmed" && status !== "shipped"` → reject ("Only confirmed or shipped orders can be completed"). Else `db.update(order).set({ status: "completed", updatedAt }).where(eq(order.id, orderId))`. `revalidatePath("/admin/orders")`.

### 4. Customer-facing stepper — `components/root/order-detail-view.tsx`
- `ORDER_STATUS_LABELS`: add `shipped: "Shipped"`.
- `STATUS_STAGES`: `[Order Placed, Confirmed, Shipped, Completed]` (4 stages).
- `statusStageIndex`: `shipped → 2`, `completed → 3`, `confirmed → 1`, else `0`.
- In `OrderStatusStepper`, when `shipped`, show a small "Shipped via {carrier} — Tracking: {number}" line under the stepper when `order.trackingNumber`/`carrierName` present (use `TruckIcon`). Cancel branch unchanged.
- In `OrderDetailView` body, after Shipping Address block, add a **Shipping/Tracking** block when `order.shippedAt`/`trackingNumber`/`carrierName` present: "Shipped on {date}" + "Carrier: {carrierName}" + "Tracking: {trackingNumber}".

### 5. Admin dashboard UI — `components/admin/orders/orders-workspace.tsx`
- `STATUS_LABELS`: add `shipped: "Shipped"`. `STATUS_VARIANT`: add `shipped: "default"`. Add `<SelectItem value="shipped">Shipped</SelectItem>` to the status filter.
- Import `{ cancelOrder, markOrderShipped, markOrderCompleted }` from `@/actions/orders`.
- Add state: `cancelTarget`, `shipTarget`, `shipCarrier`, `shipTracking`, plus toast handlers mirroring bookings (`sonner` `toast`).
- **Detail dialog footer** (replace current Close-only `DialogFooter`): 
  - Cancel button (destructive) when `status === "pending_payment" || "confirmed"` → opens cancel-confirm dialog (copy bookings' cancel dialog copy: explain stock release + refund implication).
  - Mark Shipped button when `status === "confirmed"` → opens ship dialog (tracking # + carrier inputs, both optional).
  - Mark Completed button when `status === "confirmed" || "shipped"`.
  - Keep Close button.
- Add **Cancel Confirmation dialog** (mirror bookings lines 552–582 copy: "This will release reserved stock and, if paid, attempt a refund (manual follow-up if auto-refund fails).")
- Add **Ship dialog**: two `Input`s (carrier name, tracking number) + Confirm → `markOrderShipped(orderId, {trackingNumber, carrierName})`.
- On success of any action: `toast.success`, `router.refresh()` (detail modal closes via `setDetailOrder(null)`); on error: `toast.error`.
- Show tracking info in the detail view when present (reuse the same fields now on `AdminOrderDetail`).

### 6. Reuse / note
- `markOrderShipped`/`markOrderCompleted` are single-row updates (no txn needed, like `markBookingCompleted`).
- `performOrderCancellation` refund path reuses `getActivePaymentGateway()` exactly as bookings.

---

## Edge cases — explicit tracing (from task §Edge cases)
1. **Refund failure never blocks cancel** — `refundPayment` wrapped in `try/catch`; failure leaves `pending_manual`; cancellation + stock release already committed in txn. Will simulate by forcing `getActivePaymentGateway` stub failure (env already returns `false`).
2. **Stock release correctness** — incremental `sql\`... + quantity\`` on `productVariant.stockQuantity` per `orderItem.variantId`; verify in DB.
3. **No double-cancel / no cancel completed** — guards reject `cancelled` & `completed` (and `shipped` per decision) with clear messages.
4. **Shipped gating** — `markOrderShipped` rejects non-`confirmed`; also confirm `pending_payment`/`shipped`/`cancelled`/`completed` rejected.
5. **Completed gating** — `markOrderCompleted` allows `confirmed` OR `shipped` (per decision); rejects `pending_payment`/`cancelled`.
6. **`pending_payment` skip refund** — `willRefund = paymentMode==="upfront" && transactionRef`; `pending_payment` with no captured ref → `willRefund=false` → no refund call, `refundStatus="not_applicable"`. Verify no `refundPayment` call.
7. **Stepper shows Shipped + tracking** — 4-stage stepper; tracking block renders only when present.
8. **Non-admin rejected** — all three wrappers call `requireAdmin()` first; `getOrderDetailForAdminAction` already guards.

## Manual test checklist (before marking complete)
- [ ] Cancel a paid (upfront) order with refund gateway failing → order `cancelled`, stock released, `refundStatus="pending_manual"`.
- [ ] Cancel a `pending_payment` order → `cancelled`, no refund call attempted, `refundStatus="not_applicable"`.
- [ ] Mark a `confirmed` order Shipped (with tracking # + carrier) → status `shipped`, tracking visible on `/track-delivery/[orderNumber]` with Shipped stage + tracking info.
- [ ] Mark that order Completed → full stepper reflects Placed→Confirmed→Shipped→Completed.
- [ ] Attempt ship on `pending_payment`/`shipped`/`completed` → rejected.
- [ ] Attempt complete on `pending_payment`/`cancelled` → rejected; allowed from `confirmed` AND `shipped`.
- [ ] Attempt cancel on `shipped`/`cancelled`/`completed` → rejected.
- [ ] Non-admin calling any action → `{ success: false, message: "Unauthorized" }`.
- [ ] `tsc --noEmit` + `npm run lint` clean (no new errors).

## Out of scope (documented for later stages)
Customer notification emails on status change (Stage 3), internal admin notes (Stage 4), reporting (Stage 5), returns/refunds for already-shipped/completed orders.
