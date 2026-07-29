# Memory — Promotional Email Blast + NavUser Header Refactor

Last updated: 2026-07-29

## What was built

**Promotional Email Blast System** — Admin compose-and-send UI for promotional email campaigns:
- `db/schema/promotional-email-schema.ts` — `promotional_email_log` table (id, subject, body, recipient_count, success_count, failure_count, sent_by_user_id, created_at)
- `lib/email/promotional.ts` — `sendPromotionalEmailToOptedInUsers()` — single JOIN query (`user` + `user_preferences WHERE promotional_emails_opt_in = true`), sequential per-recipient try/catch loop, HTML + plain text fallback, logs to `promotional_email_log`
- `lib/email.ts` — `sendEmail()` extended with optional `html` param (backward compatible)
- `actions/promotional-email.ts` — 3 admin-guarded server actions: `getOptedInRecipientCount`, `sendPromotionalEmail`, `getSendHistory`
- `app/admin/marketing/page.tsx` — Suspense-wrapped server component
- `components/admin/marketing/marketing-workspace.tsx` — Compose form with existing Tiptap `RichTextEditor`, confirm dialog, result stat cards, send-history data table
- `drizzle/0033_promotional_email_log.sql` + journal entry #33 — migration applied via `psql -f`
- Table count: 37 (added `promotionalEmailLog`)

**NavUser moved from sidebar footer to admin header:**
- `components/admin/layout/nav-user.tsx` — refactored with `variant` prop (`"sidebar" | "header"`); header variant shows avatar-only `Button variant="ghost" size="icon" h-8 w-8 rounded-full` with `DropdownMenu side="bottom"`; all `AvatarFallback` use `bg-primary text-primary-foreground` + dynamic first-letter initials
- `components/admin/layout/header.tsx` — converted to `"use client"` with `useSession()` + `<NavUser variant="header">` on right end (`ml-auto`)
- `components/admin/layout/app-sidebar.tsx` — NavUser removed from footer, SidebarFooter removed, unused imports cleaned
- `constants/index.ts` — `marketing` nav group added to `ADMIN_DASHBOARD_DATA` with `Send` icon (type updated in `types/index.ts`)
- `types/index.ts` — `AdminSidebarData` now includes `marketing`

**Context files updated:**
- `context/project-overview.md`, `context/architecture.md`, `context/build-plan.md`, `context/library-docs.md`, `context/progress-tracker.md`, `context/ui-registry.md` — all reflect added promotional email schema, actions, component, and NavUser header pattern

## Decisions made

- **DB migration**: `db:migrate` hangs; `db:generate`/`db:push` require TTY — future schema changes must be applied via `psql -f` with manual SQL + journal entry
- **Admin auth guard**: `requireAdmin()` local helper in each action file (same pattern as `actions/brands.ts` etc.)
- **Email body**: Rich text (not plain text) using existing Tiptap `RichTextEditor` component
- **Race condition**: User opting out between preview and send is acceptable low-stakes race — no locking
- **Per-item error isolation**: Sequential loop with try/catch per recipient — one failure does not stop others
- `npx tsc --noEmit` — 0 errors

## Problems solved

- `npm run db:migrate` hangs indefinitely — confirmed workaround: apply via `psql -f` with manual SQL + journal entry (logged in AGENTS.md and architect.md)
- eSewa sandbox callback success branch never reached — all `upfront` orders remain `pending_payment` (pre-existing, not addressed this session)

## Current state

- Promotional email system fully implemented — compose UI, core sending, send-history log all in place
- NavUser in admin header — rendered on right end with avatar-only button + initials
- `npx tsc --noEmit` — 0 errors
- `ui-registry.md` updated with "Marketing Workspace" and "Admin Header NavUser" entries
- Migration #33 applied (37 tables total)

## Next session starts with

1. Verify `/admin/marketing` page renders correctly in browser (if dev server is running and migration #33 was applied)

## Open questions

- None
