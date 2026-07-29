# Build Plan — WhiskerCare Hub

> Priority-ordered feature roadmap. Completed work is tracked in detail in `progress-tracker.md`. This file is the at-a-glance roadmap.

## ✅ Done — P0: Services Booking System (Consult Vet + Grooming)

Shipped end-to-end across Stages 1–4 plus hardening. See `progress-tracker.md` for full entries.

- **Stage 1 — Schema + Admin CRUD**: `service`, `provider`, `providerService`, `availabilityTemplate` tables; admin services/providers workspaces; `requireAdmin()`-guarded actions.
- **Stage 2 — Slot generation + blackouts**: `bookingSlot`, `providerBlackout`; `lib/services/generate-slots.ts` (30-day local-time generation, idempotent, blackout blocking); admin Open Slots preview + Blackout CRUD. (Bounded recurrence + one-off overrides added via `validFrom`/`validUntil` + `availability_override`.)
- **Stage 3 — Customer booking flow + payment seam**: `booking`, `paymentTransaction`; `PaymentGateway` interface + `EsewaGateway` (simulated fallback mode); guest + logged-in booking; `consult-vet` route group (service list → provider/slot → details → confirmation → payment); atomic conditional slot claim; lazy 15-min hold expiry.
- **Stage 4 — Admin bookings dashboard**: `booking.refundStatus`; `getBookingsForAdmin` (server-side paginated/filtered/sorted); cancel/complete/delete/refund-resolve actions; bookings workspace with filters, icon actions, `ConfirmDeleteDialog`, `Pagination`.
- **Hardening**: "Pay Now" bug fix for logged-in users (`bookingLoggedInSchema`); "both" payment mode; consult-vet skeleton loaders; expired-slot fix (`MIN_BOOKING_LEAD_MINUTES = 30`, `gt(startsAt, earliestBookable)` in both availability queries).
- **Automated slot generation**: per-provider error isolation in `generateSlotsForAllProviders`; protected cron route `GET /api/cron/generate-slots` (CRON_SECRET Bearer auth); `slot_generation_run` table (migration 0024) for audit trail; GitHub Actions daily workflow; admin "last run" status line on `/admin/providers`.
- **Customer self-service — booking lookup + cancellation**: `manageToken` (256-bit) + `confirmationCode` (6-char `A-Z0-9`) on every booking (migration 0025, backfilled); `/bookings/manage/[token]` page (detail + conditional Cancel with 2-hour lead-time guard); `/bookings/find` page (email + code → rate-limited, non-leaking redirect); shared `performBookingCancellation` for admin + customer flows; confirmation email + page include manage link + reference code; cancellation email.
- **Appointment reminder emails** — daily cron (`/api/cron/send-reminders`, GitHub Actions 02:15 UTC) emails next-day bookings, idempotent via `reminder_sent_at`.
- **Template-edit regeneration safety** (Stage F) — pre-save warning on schedule edits + explicit `reconcileSlotsForProvider` action (deletes stale unbooked, inserts fresh, never touches booked; surfaces stale booked for review).
- **Booking analytics / reporting** (Stage G) — `/admin/reports` with 5 summary stat cards (total/completed/cancelled/revenue/cancellation-rate), 3 breakdown tables (by service / by provider / by status), date-range presets (7/30/90d/this-month). Revenue = captured payment only (confirmed/completed upfront + completed pay-later), `GROUP BY`/`SUM` SQL aggregation, NPR-aware `formatCurrency`. Covers the analytics half of P1 (no charts).

---

## Remaining Roadmap

### P1 — Admin Dashboard with Analytics
- **Why:** `app/admin/dashboard` is still a placeholder. Booking analytics half is done (see Stage G `/admin/reports` above).
- **Scope:** Extend `/admin/dashboard` with stat cards (products, orders, revenue, pending bookings), recent bookings/orders, quick actions. No charts initially.

### P2 — Bug Fix: `actions/check-email.ts`
- **Why:** DNS errors cause `domainHasMailServer` to fail closed; `require()` throws in ESM.
- **Scope:** Replace `require()` with ESM `import`; make DNS failure safe-fail.

### ✅ P3 — NavUser in Admin Header
- **What:** NavUser moved from sidebar footer to right end of admin header. Avatar shows first-letter initial on `bg-primary` fallback. Same dropdown items retained. Sidebar cleaned up (removed `<SidebarFooter>`).

### P4 — Footer
- **Why:** No footer component.
- **Scope:** `components/root/footer.tsx` (brand, nav, social, copyright) + `app/layout.tsx`.

### P5 — Forgot Password
- **Why:** Link exists, no page/flow.
- **Scope:** `/auth/forgot-password` using existing `emailOTP` `forget-password` OTP type.

### P6 — User Account Management Pages
- **Why:** Header dropdown references pages that don't exist.
- **Scope:** `/user/profile`, `/user/reviews`.

### Deferred / Blocked
- **Facebook OAuth** — disabled, no credentials.
- **Track Delivery** (`/track-delivery`) — undefined scope.
- **Admin Analytics charts** (`/admin/analytics`) — chart library decision pending.
- **Dark mode** — tokens defined; app forces `light` class; no toggle UI.
- **Stripe refactor + order-checkout payment integration** — deferred beyond the booking scope.

### Technical Debt (Low Priority)
- Enable React Compiler ESLint plugin (currently disabled).
- Replace `<img>` with Next.js `<Image>` where possible (pre-existing lint warnings).
- Add `ThemeProvider` for `next-themes` (sonner uses `useTheme` but none mounted).
- Review unused `SELECT` before INSERT pattern (Drizzle handles `conflictTarget` natively).
