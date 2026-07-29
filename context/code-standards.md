# Code Standards

Implementation rules and conventions for WhiskerCare Hub. The AI agent must follow these in every session without exception. These rules prevent pattern drift across sessions.

---

## Engineering Mindset

The AI agent on this project operates as a senior engineer. This means:

- **Think before implementing** — understand what is being built and why before writing a single line
- **Read context files first** — never assume, always verify against `project-overview.md`, `ui-rules.md`, `ui-registry.md`, and `code-standards.md`
- **Scope is sacred** — only build what the current feature requires. Never go beyond scope even if it seems helpful
- **Every feature must be verifiable** — if it cannot be checked with `npm run lint` immediately after implementation, it is incomplete
- **Clean over clever** — simple readable code that a junior developer can understand is always preferred over clever abstractions
- **One thing at a time** — complete one feature fully before touching the next
- **Failures are expected** — wrap operations in try/catch, log failures, never let one failure crash everything
- **Update context files** — after every feature, update `progress-tracker.md` and `ui-registry.md`

---

## TypeScript

- Strict mode enabled in tsconfig.json — no exceptions
- Never use `any` — use `unknown` and narrow the type
- Never use type assertions (`as SomeType`) unless absolutely necessary and commented why
- All function parameters and return types must be explicitly typed
- Use `type` for object shapes and unions — use `interface` only for extendable component props
- All async functions must have proper error handling — never let promises float unhandled
- Use `const` by default — only use `let` when reassignment is necessary

---

## Next.js 16 Conventions

- App Router only — no Pages Router
- React 19 — use React 19 APIs throughout
- All components are Server Components by default
- Only add `"use client"` when the component requires:
  - `useState` or `useReducer`
  - `useEffect`
  - Browser APIs
  - Event listeners
  - Third party client-only libraries
- Never add `"use client"` to layout files unless absolutely required
- Data fetching happens in Server Components — never fetch in Client Components directly
- Route handlers live in `app/api/` — never put business logic directly in route handlers
- Server Actions live in `actions/` — never define Server Actions inline in components
- Caching is uncached by default — all dynamic code runs at request time
- Always read Next.js documentation (`node_modules/next/dist/docs/`) before implementing any Next.js specific feature — APIs may differ from training data
- Call the `next-devtools` MCP `init` tool before making Next.js code changes when the server is available

---

## File and Folder Naming

- Folders: kebab-case — `hero-section`, `brands`
- Component files: PascalCase — `BrandEditorPanel.tsx`, `CategoryTree.tsx`
- Utility files: camelCase — `utils.ts`, `upload.ts`
- Type files: camelCase — `index.ts`
- API route files: always `route.ts`
- Server Action files: camelCase — `brands.ts`, `category.ts`, `hero-carousel.ts`
- One component per file — never export multiple components from one file
- Index files only in `components/ui/` — never barrel export from other folders
- DB query files: camelCase in `db/query/` — `brands.ts`, `category.ts`
- DB schema files: camelCase in `db/schema/` — `product-schema.ts`, `auth-schema.ts`

---

## Component Structure

Every component follows this exact order:

```typescript
"use client"; // only if needed

// 1. External imports
import { useState } from "react";
import { Button } from "@/components/ui/button";

// 2. Internal imports
import { cn } from "@/lib/utils";

// 3. Type definitions
type Props = {
  brandId: string;
};

// 4. Component
export function ComponentName({ brandId }: Props) {
  // state
  // derived values
  // handlers
  // return JSX
}
```

- Never use default exports for components — always named exports
- Props type defined directly above the component — not in a separate types file unless shared
- No inline styles — all styling via Tailwind classes using CSS variables from our design system
- No hardcoded hex values or raw Tailwind color classes — always use theme tokens (`text-foreground`, `bg-card`, etc.)

---

## Server Actions

```typescript
// actions/brands.ts

"use server";

import { eq } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { headers } from "next/headers";

import { db } from "@/db";
import { auth } from "@/lib/auth";

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (session?.user.role !== "admin") {
    return { success: false as const, message: "Unauthorized" };
  }
  return { success: true as const };
}

export async function createBrand(input: BrandInput) {
  const authCheck = await requireAdmin();
  if (!authCheck.success) return authCheck;

  try {
    // validate + insert
    revalidatePath("/admin/brands");
    revalidateTag("brands", "max");
    return { success: true, brand: created };
  } catch (error) {
    return { success: false, message: String(error) };
  }
}
```

- Every Server Action calls `requireAdmin()` first for admin-only operations
- Every Server Action returns `{ success: boolean, message?: string, ...data }`
- Always call `revalidatePath` and `revalidateTag` after mutations
- Never throw from Server Actions — always return the error
- Pre-check slug uniqueness before insert/update (SELECT before INSERT)
- **Zod validation required before DB operations**: use `schema.safeParse(input)` for creates, `schema.partial().safeParse(input)` for updates
  - On failure: return `{ success: false, message: formatZodError(error) }`
  - Schemas live in `validation/` by domain (`product.ts`, `category.ts`, `brand.ts`, `hero-carousel.ts`) — import from `@/validation` (index.ts re-exports all)
- **Client-side validation uses same Zod schemas**: react-hook-form + `@hookform/resolvers/zod` with `zodResolver(schema)` in FormField-based forms; `variantSchema.safeParse()` directly for non-FormField variant forms
  - Editor panels own their `useForm` instance; initialize via `form.reset()` on prop change
  - Wrap fields with shadcn `FormField`, `FormControl`, `FormMessage` from `@/components/ui/form`
  - Image upload custom components accept `value`/`onChange` props (not direct FormField usage)

---

## Database Queries

```typescript
// db/query/brands.ts

import { cacheLife, cacheTag } from "next/cache";
import { asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { brand } from "@/db/schema";

export type BrandRow = {
  id: string;
  name: string;
  // ...
};

export async function getBrands() {
  "use cache";
  cacheLife("hours");
  cacheTag("brands");

  const rows = await db.select().from(brand).orderBy(asc(brand.name));
  return rows.map((row) => ({ /* map to BrandRow */ }) satisfies BrandRow);
}
```

- All read queries live in `db/query/`
- Use `"use cache"` directive for caching with `cacheLife` and `cacheTag`
- Export a typed row type for each table
- Map DB rows to typed objects before returning

---

## Error Handling

- Never use empty catch blocks — always log or handle
- Errors return `{ success: false, message: string }` — never throw
- User-facing errors must be human readable — never expose raw error messages
- Server Action errors return the message — the client shows it via `sonner` toast

---

## Import Aliases

Always use the `@/` alias — never use relative imports that go up more than one level.

```typescript
// Correct
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { db } from "@/db";
import { brand } from "@/db/schema";

// Never
import { Button } from "../../../components/ui/button";
```

---

## Comments

- No comments explaining what the code does — code must be self-explanatory
- Comments only for why — explaining a non-obvious decision
- Never leave TODO comments in committed code

---

## Dependencies

Never install a new package without a clear reason. Before installing anything check:

1. Does shadcn/ui already have this component?
2. Does Next.js already provide this functionality?
3. Is there a simpler native solution?

Approved dependencies for this project:

- `next` — Framework
- `react`, `react-dom` — React 19
- `typescript` — Type checking
- `tailwindcss`, `@tailwindcss/postcss` — Styling
- `tw-animate-css`, `tailwind-merge`, `clsx`, `class-variance-authority` — CSS utilities
- `lucide-react` — Icons
- `shadcn/ui` components (via CLI) — UI primitives
- `next-themes` — Theme provider
- `sonner` — Toasts
- `better-auth`, `@better-auth/utils` — Authentication
- `drizzle-orm`, `drizzle-kit` — ORM
- `pg`, `@types/pg` — PostgreSQL driver
- `dotenv` — Environment loading (seeds)
- `tsx` — TypeScript execution for seeds
- `cmdk` — Command palette (search)
- `embla-carousel-react` — Carousel
- `radix-ui` — Underpins shadcn components
- `eslint`, `eslint-config-next` — Linting
- `next-devtools-mcp` — MCP dev tools
 - `zod` — Schema validation for admin forms
 - `@tiptap/react` — Rich text editor (React integration)
 - `@tiptap/pm` — Tiptap ProseMirror dependency
 - `@tiptap/starter-kit` — Tiptap core extensions (bold, italic, headings, lists, etc.)
 - `@tiptap/extension-link` — Tiptap link extension

 Do not install any other packages without updating this list first.

---

## Environment Variables

All environment variables defined in `.env` for development. Never hardcode any key, URL, or secret anywhere in the codebase.

| Variable                  | Used In                       |
| ------------------------- | ----------------------------- |
| `DATABASE_URL`            | `db/index.ts`                 |
| `BETTER_AUTH_SECRET`      | `lib/auth.ts`                 |
| `BETTER_AUTH_URL`         | `lib/auth.ts`                 |
| `GOOGLE_CLIENT_ID`        | `lib/auth.ts`                 |
| `GOOGLE_CLIENT_SECRET`    | `lib/auth.ts`                 |
| `ADMIN_EMAIL`             | `db/seed/admin-seed.ts`       |
| `ADMIN_PASSWORD`          | `db/seed/admin-seed.ts`       |
| `ADMIN_NAME`              | `db/seed/admin-seed.ts`       |
| `DB_SSL`                  | `db/index.ts`                 |
| `SMTP_HOST`               | `lib/email.ts`                |
| `SMTP_PORT`               | `lib/email.ts`                |
| `SMTP_USER`               | `lib/email.ts`                |
| `SMTP_PASSWORD`           | `lib/email.ts`                |
| `SMTP_FROM`              | `lib/email.ts`                |
| `NEXT_PUBLIC_APP_URL`    | `lib/auth-client.ts`, `lib/payments/*`, callback/redirect URLs |
| `PAYMENT_GATEWAY`        | `lib/payments/get-gateway.ts` (default `"esewa"`) |
| `ESEWA_MERCHANT_CODE`    | `lib/payments/esewa-gateway.ts` (empty → simulated mode) |
| `ESEWA_SECRET_KEY`       | `lib/payments/esewa-gateway.ts` (HMAC-SHA256 signature) |
| `CRON_SECRET`            | `app/api/cron/generate-slots/route.ts` (Bearer auth; must match GitHub Actions repo secret) |

---

## Auth Patterns

- Better Auth is configured in `lib/auth.ts` (server) and `lib/auth-client.ts` (client)
- Session retrieval on server: `auth.api.getSession({ headers: await headers() })`
- Admin guard: `requireAdmin()` helper in each server action file
- Route protection: `proxy.ts` handles `/admin/:path*`, `/user/:path*`, `/login`, `/signup`, `/verify-email`
- Client sign-out: `authClient.signOut()` — redirects to `/` (home page)
- Login uses server action (`actions/sign-in.ts`) with server-side redirect
- **`nextCookies()` plugin must be last in the `plugins` array** — ensures all `Set-Cookie` headers from preceding plugins are captured
- **Email verification**: `emailOTP` plugin with `sendVerificationOnSignUp: true`, `overrideDefaultEmailVerification: true`, Nodemailer callback in `lib/email.ts`
- **Rate limiting**: `rateLimit: { enabled: true }` — production-only, memory storage, defaults (3 req/10s auth, 3 req/60s email-otp, 100 req/10s others)
- **`redirectTo` pattern**: Auth pages read `?redirectTo` param; validated as safe relative path (`startsWith("/") && !startsWith("//")`) before `router.push`; preserved through cross-links and verify-email flow
- **Auth pages must be wrapped in `Suspense`** when using `useSearchParams()` — inner form extracted to separate component (e.g., `LoginForm`, `SignUpForm`)
- **Disposable email detection**: `actions/check-email.ts` — three-tier (live GitHub blocklist → npm package fallback → DNS-over-HTTPS MX/A/AAAA check); DB uniqueness check removed to avoid leaking account existence
- **Signup password rules**: Zod `signUpSchema` enforces 8+ chars, uppercase, lowercase, digit, special char; `PasswordStrength` component mirrors same rules visually

---

## Admin Workspace Pattern

All admin management pages follow the split-view workspace pattern:

```
Page (Server Component)
  └── Workspace (Client Component)
       ├── Left panel: List/Tree/Table card
       │    ├── Header with title + count
       │    └── Item rows with selection state
       └── Right panel: Editor card (or empty state)
            ├── CardHeader with title + subtitle
            └── CardContent with form fields
```

- Layout: `xl:grid-cols-[380px_minmax(0,1fr)] gap-6`
- List rows: `rounded-lg border px-3 py-2.5` with `hover:bg-muted/30` and `border-primary/50 bg-muted/50` for selected
- Editor panel: `Card > CardHeader border-b border-border + CardContent flex flex-col gap-5 p-4`
- Create via Dialog, edit inline
- State: `useState` for selected item + draft, `useTransition` for mutations
- Delete: `ConfirmDeleteDialog` wrapper with `Promise`-returning handler
- Save: capture values before `startTransition`, call `router.refresh()` after success

---

## Security Patterns

### Cart Ownership Guards
- `updateDbCartQuantity`, `removeFromDbCart`, `addToDbCart` must verify cart ownership via `cart.userId` join before mutation
- `addToDbCart` uses variant-aware matching (`isNull` for null variantId) to prevent duplicate cart items
- Guest cart items enriched server-side via `enrichGuestCartItems` — never expose product metadata in localStorage

### File Cleanup Ordering
- File deletion happens AFTER DB write succeeds, never before — prevents data loss on write failure
- `updateCategory`, `updateBrand`, `updateHeroCarouselSlide` read old image path before DB write, delete after success
- `deleteHeroCarouselSlide` uses `deleteImageIfUnused` to check remaining references before deleting shared files
- `deleteImageFile` resolves `..` then checks against `public/upload/` boundary (path traversal protection)

### Order Security
- `placeOrder` requires Zod schema validation on input
- Stock pre-check runs for every item before any mutation
- Stock decrement is atomic inside `db.transaction()` — all items succeed or none do
- Errors are logged to console before returning `{ success: false }`
- Order confirmation page verifies user ownership via session + `order.userId`

### Redirect Safety
- All `redirectTo` params must be validated as safe relative paths before use: `redirectTo?.startsWith("/") && !redirectTo.startsWith("//")`
- Applies to: `proxy.ts` (server-side `NextResponse.redirect`), login, signup, and verify-email pages (client-side `router.push`)
- Pass `redirectTo` through auth page cross-links: `/signup?redirectTo=...` ↔ `/login?redirectTo=...`
- Google OAuth passes `redirectTo` as `callbackURL` option
- Never redirect to absolute URLs or protocol-relative URLs from user-supplied params

### Data Integrity
- `cart_item` has `uniqueIndex` on `(cartId, productId, variantId)` — no duplicate cart items
- `orderItem.productId` FK uses `onDelete: "restrict"` — never auto-delete order items when product deleted
- `productImage` composite FK `(variantId, productId)` → `productVariant(id, productId)` with `ON DELETE CASCADE` enforces cross-product integrity at DB level
- `productVariant` has `uniqueIndex` on `(id, productId)` to support the composite FK

---

## Shared Logic

### Navigation Data
- `getPublicNavigation()` in `db/query/navigation.ts` returns `PublicNavItem[]` — DB-backed `nav_item` table with `columnGroup` for dropdown column grouping
- Both `header.tsx` and `mobile-nav.tsx` consume `PublicNavItem[]` from the layout server component
- Admin CRUD lives in `actions/navigation.ts`; admin UI in `components/admin/navigation/`
- `lib/navigation-data.ts` was deleted — use `getPublicNavigation()` instead
- Featured description fallback: `node.description || \`Shop all ${node.name.toLowerCase()} products.\``

### Image Placeholder Pattern
- Missing product/variant images use `bg-muted` container with lucide `ImageIcon` in `text-muted-foreground/30`
- Never use emoji or hardcoded fallback text
- Applies to cart drawer thumbnails, product image gallery empty state

### Carousel Initialization
- shadcn `Carousel` must call `onSelect(api)` on mount via `requestAnimationFrame` to seed initial `canScrollPrev`/`canScrollNext` state
- Never call `setState` synchronously in `useEffect` body — React Compiler flags it as cascading renders
- Use `requestAnimationFrame(() => onSelect(api))` inside the listener registration effect

---

## Tailwind Token Validation

- Never use invalid Tailwind tokens — always use design system tokens
- `bg-primary-foreground` — for active indicators on primary-colored backgrounds (e.g., header nav underline)
- `bg-background` — for dropdown menus on primary backgrounds
- `bg-muted` — for image placeholder containers
- `text-muted-foreground` — for secondary/muted text
- `text-muted-foreground/30` — for placeholder icons inside muted containers
- Never use `bg-primary-background` or other non-existent tokens

---

## Linting

- Every code change must pass `npm run lint` with zero errors before completion
- Pre-existing warnings are acceptable; new warnings are not
- Common lint traps to avoid:
  - React Compiler flags `setState` calls inside `useEffect` body — wrap in `requestAnimationFrame` or move to event handler
  - React Compiler flags conditional hook calls — never call hooks inside `if` blocks
  - ESLint flags unused imports — remove imports made unnecessary by refactors
