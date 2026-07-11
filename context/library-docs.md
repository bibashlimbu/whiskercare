# Library-Specific Patterns

## Authentication — Better Auth v1.6

**Files:** `lib/auth.ts` (server), `lib/auth-client.ts` (client)

### Server Config (`lib/auth.ts`)
- Drizzle adapter with `provider: "pg"` — import `* as schema` from `@/db/schema`
- `nextCookies()` plugin **must be last** in `plugins` array
- `emailOTP` plugin with `sendVerificationOnSignUp: true`, `overrideDefaultEmailVerification: true`, `expiresIn: 300`
- Custom `sendVerificationOTP` callback uses Nodemailer via `sendEmail()` from `lib/email.ts`
- `rateLimit: { enabled: true }` — production-only, memory storage (3 req/10s auth, 3 req/60s email-otp, 100 req/10s others)
- Google OAuth: `clientId` + `clientSecret` from env
- Custom `role` field on user (`"user" | "admin"`), not inputtable via forms

### Client Config (`lib/auth-client.ts`)
- `createAuthClient({ baseURL: process.env.NEXT_PUBLIC_APP_URL!, plugins: [emailOTPClient()] })`
- Exports `useSession` hook from `better-auth/react`

### Key Patterns
- Server session check: `auth.api.getSession({ headers: await headers() })`
- Admin guard: custom `requireAdmin()` in each server action file
- Client sign-out: `authClient.signOut()` — redirects to `/`
- Login uses server action (`actions/sign-in.ts`) with server-side `redirect()`
- All auth pages wrapped in `Suspense` for `useSearchParams()` (redirectTo support)

## Database — Drizzle ORM + drizzle-kit

**Files:** `db/index.ts`, `drizzle.config.ts`

### Connection
```ts
export const db = drizzle({
  connection: { connectionString: process.env.DATABASE_URL!, ssl: DB_SSL === "true" }
});
```

### Config
- `dialect: 'postgresql'`, schema: `./db/schema/index.ts`, output: `./drizzle/`
- Scripts: `db:generate`, `db:migrate`, `db:push`, `db:studio`

### Cached Queries (`db/query/`)
- All read queries use `"use cache"` directive with `cacheLife(...)` + `cacheTag(...)`
- Cache tags: `"products"`, `"categories"`, `"brands"`, `"reviews"`, `"wishlist-<userId>"`, `"orders-<userId>"`, `"carousel"`
- Admin mutations call `revalidatePath(...)` + `revalidateTag(tag, "max")` after every write
- Export typed row types (e.g., `ProductRow`, `CategoryNode`)

### Migrations
- Auto-generated via `drizzle-kit generate`, applied via `drizzle-kit migrate` or `psql`
- 13 migrations applied (0000–0013)

## UI — shadcn/ui (radix-nova style)

**Config:** `components.json` — style `radix-nova`, baseColor `neutral`, iconLibrary `lucide`

### Installed Components (40+)
| Category | Components |
|---|---|
| Base | button, input, label, badge, card, separator, avatar, switch, select, textarea |
| Navigation | navigation-menu, dropdown-menu, sidebar, sheet, breadcrumb, collapsible |
| Overlay | dialog, tooltip, scroll-area, command, popover |
| Layout | accordion, form, table, tabs |
| Utilities | sonner (toast), skeleton, carousel, aspect-ratio |
| Custom | rich-text-editor (Tiptap), lens (Magic UI hover magnifier) |

### Style Conventions
- Import from `@/components/ui/<name>` — e.g., `import { Button } from "@/components/ui/button"`
- All use the unified `"radix-ui"` package (not `@radix-ui/react-*`) except `label` which uses `@radix-ui/react-label`
- Class merging via `cn()` from `@/lib/utils` (`twMerge(clsx(inputs))`)

## Forms — react-hook-form + @hookform/resolvers + Zod

**Files:** `components/ui/form.tsx` (shadcn wrapper), `validation/*.ts` (Zod schemas)

### Pattern
```tsx
const form = useForm<FormValues>({
  resolver: zodResolver(schema),
  defaultValues: { ... }
});
```
- All admin editor panels own their `useForm` instance; initialize via `form.reset()` on prop change
- Create dialogs use their own `useForm` — no `draft`/`onChange` pattern
- Wrapped with shadcn `<Form>`, `<FormField>`, `<FormControl>`, `<FormMessage>`
- `useFieldArray` is NOT used — variant/attribute arrays handled manually
- Same Zod schemas used on both client and server (import from `@/validation`)

## Icons — lucide-react

- Import individual icons: `import { Heart, ShoppingCart } from "lucide-react"`
- All icons use `size-4` default sizing (adjusted per context)
- Names are PascalCase (e.g., `ArrowRightIcon`, `CheckCircle2`, `Loader2Icon`)

## Toast — sonner

- Import: `import { toast } from "sonner"` — NOT `toast` from `@/components/ui/sonner`
- Usage: `toast.success("message")` / `toast.error("message")` — no `toast.promise()`, `toast.warning()`, or `toast.info()`
- `<Toaster position="top-center" richColors />` mounted in root `app/layout.tsx`
- Custom `components/ui/sonner.tsx` wraps default `<Sonner>` with theme integration (uses `useTheme` from `next-themes` but no `ThemeProvider` is mounted — theme falls back to `"system"`)

## Search UX — cmdk

- Wrapped as shadcn `command.tsx` — re-exports `CommandPrimitive.Input`, `List`, `Empty`, `Group`, `Item`, `Separator`
- `shouldFilter={false}` — server-side filtering, not cmdk's built-in filter
- Used in `search-bar.tsx` for product search suggestions
- Lazy fetches on focus (not on mount); `loaded` guard prevents duplicate network calls

## Carousel — embla-carousel-react

- Two usage patterns:
  1. **shadcn `carousel.tsx` wrapper** — generic carousel with prev/next/dots for product image galleries
  2. **Direct `useEmblaCarousel()`** in `hero-carousel.tsx` — hero banner with autoplay, hover pause, responsive images
- Hero carousel does NOT use the shadcn wrapper — uses Embla directly for API access

## Rich Text — Tiptap

- Single wrapper component: `components/ui/rich-text-editor.tsx`
- Extensions: `StarterKit` (headings h2,h3 only) + `Link`
- Controlled via `value`/`onChange` props (not `editor` prop)
- `immediatelyRender: false` for SSR safety
- `onUpdate` normalizes `'<p></p>'` to `""` for nullable DB columns
- `editable={false}` for read-only display
- Toolbar: bold, italic, strikethrough, h2, h3, bullet list, ordered list, blockquote, code block, link, undo, redo

## Animations — motion (Framer Motion successor)

- Only used in `components/ui/lens.tsx` (Magic UI hover magnifier)
- Exports: `motion`, `AnimatePresence`, `useMotionTemplate`
- Not used elsewhere — no page transitions, no layout animations

## Email — Nodemailer

- File: `lib/email.ts`
- Lazy `getTransporter()` — creates SMTP transport on first call
- `secure: true` when `SMTP_PORT === "465"`
- Exports `sendEmail({ to, subject, text })` — plain text only
- Called by Better Auth's `emailOTP` plugin callback

## Images — Upload (no third-party library)

- **No upload library** (no UploadThing, no Cloudinary, no S3)
- `lib/upload.ts` uses Node.js `fs/promises` — `writeFile`, `mkdir`, `unlink`
- Validates MIME type (PNG/JPEG/WebP), file size (5MB max), magic bytes
- Sanitizes subfolder paths (path traversal prevention)
- Generates filenames: `${Date.now()}-${random}.ext`
- Base dir: `public/upload/` via `BASE_UPLOAD_DIR` from `@/constants`
- `deleteImageFile(url)` bounds-checks against `public/upload/` before deletion

## Client State — localStorage (no state management library)

- Guest cart: `lib/cart.ts` — `getGuestCart()`, `setGuestCart()`, `addToGuestCart()`, etc.
- Guest wishlist: `lib/wishlist.ts` — `getGuestWishlist()`, `toggleGuestWishlist()`, etc.
- Cross-tab sync via `CustomEvent("cart-updated")` / `CustomEvent("wishlist-updated")`
- SSR safety: `typeof window === "undefined"` guards
- hydration safety: `useSyncExternalStore` with server snapshot returning safe defaults

## Package.json — Quick Reference

| Library | Version | Category |
|---|---|---|
| next | 16.2.9 | Framework |
| react / react-dom | 19.2.4 | UI Runtime |
| tailwindcss | ^4 | Styling |
| shadcn | ^4.12.0 | UI CLI |
| better-auth | ^1.6.20 | Auth |
| drizzle-orm | ^0.45.2 | ORM |
| drizzle-kit | ^0.31.10 | Migrations |
| pg | ^8.22.0 | Postgres driver |
| zod | (bundled via deps) | Validation |
| react-hook-form | ^7.80.0 | Forms |
| @hookform/resolvers | ^5.4.0 | Form resolvers |
| @tiptap/* | ^3.27.1 | Rich text |
| embla-carousel-react | ^8.6.0 | Carousel |
| cmdk | ^1.1.1 | Search UX |
| sonner | ^2.0.7 | Toasts |
| motion | ^12.42.0 | Animations |
| lucide-react | ^1.21.0 | Icons |
| nodemailer | ^9.0.3 | Email |
| radix-ui | ^1.6.0 | Headless primitives |
| next-themes | ^0.4.6 | Theme |
| clsx / tailwind-merge | — | CSS utilities |
| class-variance-authority | ^0.7.1 | Component variants |
| tw-animate-css | ^1.4.0 | CSS animations |
| disposable-email-domains | ^1.0.62 | Email validation |
| dotenv | ^17.4.2 | Env loader |
| eslint | ^9 | Linting |
| typescript | ^5 | Type checker |
| tsx | ^4.22.4 | TS execution |
| next-devtools-mcp | ^0.3.10 | MCP dev tools |
