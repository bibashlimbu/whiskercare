# Stage 5 — Order Tracking (Public Lookup + My Orders)

> Final stage of the 5-stage product order flow. Mirrors the booking system's
> `/bookings/find` + `/bookings/manage/[token]` pattern (Stage B).

## Confirmed decisions
- **Route:** `/track-delivery` (matches existing header truck-icon href in `constants/index.ts:87`). No header change needed.
- **Detail protection:** form submits → redirect to `/track-delivery/[orderNumber]?email=...` → detail page **re-runs `findOrderByNumberAndEmail` server-side** (rate-limited). URL alone with wrong/no email → generic failure. Mirrors booking token-redirect + manage-page re-fetch.
- **Status label:** `completed` → **"Completed"** (honest given no shipment-tracking granularity).
- **Reuse `/orders/[id]/confirmation`** as single detail surface for both post-checkout and My Orders. No second detail route.

## Deliverables

### 1. `db/query/orders.ts` — add `findOrderByNumberAndEmail`
```ts
export async function findOrderByNumberAndEmail(orderNumber: string, email: string): Promise<OrderWithItems | null>
```
`leftJoin(user)` + `or(eq(order.guestEmail, email), eq(user.email, email))`. Returns `OrderWithItems | null`. No caching.

### 2. `validation/orders.ts` + `validation/index.ts`
Add `findOrderTrackSchema = z.object({ email: ..., orderNumber: ... })`. Export from validation barrel.

### 3. `actions/orders.ts` — add `findOrderByNumberAndEmailAction`
Mirror `findBookingByConfirmation`:
- Parse with `findOrderTrackSchema`.
- Dual `checkRateLimitDb("orders/track:email:"+email, 5, 60000)` + `("orders/track:ip:"+ip, 5, 60000)`.
- Block → `{ success:false, reason:"rate_limited", message:"Too many attempts..." }`.
- Null → `{ success:false, message:"No order found matching those details." }` (identical for wrong number or wrong email).
- Success → `{ success:true, orderNumber }`.

### 4. `components/root/order-detail-view.tsx` (new)
Shared renderer. Customer-safe labels:
- `ORDER_STATUS_LABELS`: `pending_payment`→"Awaiting Payment", `confirmed`→"Order Confirmed", `cancelled`→"Cancelled", `completed`→"Completed".
- `ORDER_REFUND_LABELS`: `pending_manual`→"A refund is being processed...", `processed`→"Your refund has been processed.", `failed`→"We were unable to process your refund automatically...".
- Items (snapshot), total, shipping address (snapshot), payment-mode label.
- No cart-clear side effect.

### 5. `/track-delivery` (new) — public lookup page
`app/(root)/track-delivery/page.tsx` + `components/root/order-track-form.tsx`: Order Number + Email. On success → `router.push(/track-delivery/[orderNumber]?email=...)`. Rate-limited → long toast. Authed → show "View my orders" link.

### 6. `/track-delivery/[orderNumber]` (new) — gated detail page
Server page reads `?email=`, calls `findOrderByNumberAndEmail` (rate-limited). Null → generic failure. Found → `<OrderDetailView>`.

### 7. `/user/orders/page.tsx` (fix)
- Fix `statusStyles` map (remove `shipped`/`delivered`; add `pending_payment`/`confirmed`/`cancelled`/`completed`).
- Fix redirect mismatch: line 16 `/user/dashboard/orders` → `/user/orders`.
- `OrderCard` keeps linking to `/orders/[id]/confirmation`.

### 8. `/orders/[id]/confirmation` (reuse, conditional tweak)
Header copy becomes status-aware: confirmed/completed for older orders show neutral "Your Order" framing instead of celebratory "Order Confirmed!".

## Files
- **New:** `app/(root)/track-delivery/page.tsx`, `app/(root)/track-delivery/[orderNumber]/page.tsx`, `components/root/order-track-form.tsx`, `components/root/order-detail-view.tsx`
- **Edit:** `db/query/orders.ts`, `actions/orders.ts`, `validation/orders.ts`, `validation/index.ts`, `app/user/orders/page.tsx`, `app/(root)/orders/[id]/confirmation/page.tsx`
- **Unchanged:** `constants/index.ts`, `db/schema/*`

## Edge cases
1. Non-leaking: single generic null path for wrong number OR wrong email.
2. Rate limit: dual DB keys 5/60s (IP/DB-backed).
3. Authed order via public lookup: join `user.email`.
4. Direct URL sans email: re-check null → generic.
5. Snapshots: display reads `orderItem` + `order.shippingAddress` only.
6. Refund-safe labels: mapped, never raw.
7. My Orders isolation: confirmation page's `isOwner` `notFound()` guard.
