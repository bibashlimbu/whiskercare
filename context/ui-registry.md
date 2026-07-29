# UI Registry

## Tooling - Next.js MCP Server

File: `.mcp.json`, `.codex/config.toml`, `AGENTS.md`
Last updated: 2026-06-26

**Pattern notes:**
- No UI surface changed.
- Next.js DevTools MCP is configured as `next-devtools` via `npx -y next-devtools-mcp@latest`.
- Codex uses project-local `.codex/config.toml` with Windows environment values and `startup_timeout_ms = 20_000`.
- Future Next.js code work should call the MCP `init` tool first when available.

## Header (Primary Background)

File: `components/root/layout/header.tsx`
Last updated: 2026-07-11

| Property         | Class                                                                 |
| ---------------- | --------------------------------------------------------------------- |
| Background       | `bg-primary` (full header), `bg-primary-foreground/5` (nav zone)     |
| Border           | `border-t border-primary-foreground/20` (nav zone separator)         |
| Border radius    | `rounded-md` (nav items), `rounded-full` (active indicator dot)      |
| Text — primary   | `text-primary-foreground` (headings, active links)                   |
| Text — secondary | `text-primary-foreground/80` (inactive nav links)                    |
| Text — muted     | `text-primary-foreground/60` (search placeholder, secondary icons)   |
| Spacing          | `px-4` container, `py-2.5` top row, `gap-4` / `md:gap-6`            |
| Hover state      | `hover:bg-primary hover:text-primary-foreground` (nav items)         |
| Action link tooltip | Wrapped `<Button>` in `<Tooltip>` with `{label}` in `<TooltipContent>` |
| Hover state | `hover:bg-white/15 hover:text-primary-foreground` (action icons) |
| Shadow | `shadow-sm` |
| Accent usage     | `h-1 bg-primary-foreground/20` top accent bar                        |
| Active indicator | `after:h-0.5 after:bg-primary-foreground after:rounded-full`         |

**Pattern notes:**
- Nav items on primary background use white overlay (`bg-white/*`) for hover visibility instead of `bg-primary-foreground/*` which was too subtle.
- The nav bar row is `hidden md:block` — mobile navigation is delegated entirely to the `MobileNav` slide-out sheet.
- Active nav items get a bottom indicator bar (pseudo-element) rather than a background color change.
- The mega-menu dropdown uses `bg-background` (light) — hover there uses `hover:bg-muted/50 hover:text-foreground`.
- Nav items are now built dynamically from the database via `getPublicNavigation()` (DB-backed `nav_item` table with `columnGroup` for dropdown column grouping).
- Items with no `columns` render as plain links. Items with `columns` render as dropdown triggers with multi-column mega-menu content.
- External links open in a new tab (`target="_blank" rel="noopener noreferrer"`).
- Badge pills render inline next to child labels (`Badge variant="secondary"`).
- The Wishlist action link is rendered via `WishlistBadgeButton` (not the generic `actionLinks` mapping) — shows a live item count badge matching the cart badge pattern; SSR-safe via `useSyncExternalStore`.
- Props changed from `categories?: CategoryNode[]` to `navItems?: PublicNavItem[]`.

## Header — Mega-Menu Dropdown

File: `components/root/layout/header.tsx`
Last updated: 2026-07-11

| Property         | Class                                              |
| ---------------- | -------------------------------------------------- |
| Background       | `bg-background` via `NavigationMenuContent`        |
| Border           | `ring-1 ring-foreground/10`                        |
| Border radius    | `rounded-lg`                                       |
| Text — primary   | `text-foreground` (titles, link text)              |
| Text — secondary | `text-foreground/80` (link text default)           |
| Text — muted     | `text-muted-foreground` (column headings)          |
| Spacing          | `px-5 py-4` columns, `gap-0.5` between links      |
| Hover state      | `hover:bg-muted/50 hover:text-foreground` (links)  |
| Divider          | `w-px bg-border` (between columns)                 |

**Pattern notes:**
- Columns are now grouped by `columnGroup` field from the `nav_item` table — children with the same `columnGroup` value appear under one headed column.
- Column headings use uppercase: `text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground`.
- Badge pills render inline: `Badge variant="secondary"` with `rounded-full px-1.5 text-[9px]`.
- External links open in new tab with `target="_blank" rel="noopener noreferrer"`.
- Max 6 columns enforced via `MAX_NAV_DROPDOWN_COLUMNS = 6`.

## Header — Mobile Nav

File: `components/root/layout/mobile-nav.tsx`
Last updated: 2026-07-11

| Property         | Class                                             |
| ---------------- | ------------------------------------------------- |
| Background       | `bg-background` (sheet)                           |
| Border           | `border-b border-border` (item dividers)          |
| Border radius    | `rounded-lg` (icon containers), `rounded-md` (links) |
| Text — primary   | `text-foreground` (item labels) |
| Text — secondary | `text-foreground/80` (default link text)          |
| Text — muted     | `text-muted-foreground` (column headings, descriptions) |
| Spacing          | `px-4` items, `py-3.5` link rows                  |
| Hover state      | `hover:bg-muted/50 hover:text-foreground` (links) |
| Icon containers  | `bg-primary/10` with `text-primary` icons         |

**Pattern notes:**
- Section headers for dropdown columns inside the sheet use `text-[11px] font-semibold uppercase tracking-wider text-muted-foreground`.
- Chevron icons are `text-muted-foreground/30` to `text-muted-foreground/40`.
- Each nav item section is separated by `border-b border-border`.
- Nav items built dynamically from `PublicNavItem[]` (DB-backed via `getPublicNavigation()`). Props changed from `categories: CategoryNode[]` to `navItems: PublicNavItem[]`.
- External links open in new tab. Badge pills render inline next to child labels.
- Children are grouped by `columnGroup` from the nav_item table.

## Header — Search Bar

File: `components/root/search-bar.tsx`
Last updated: 2026-07-08

| Property              | Class                                                                 |
| --------------------- | --------------------------------------------------------------------- |
| Background            | `bg-white/10` (input), `focus-within:bg-white/20`                     |
| Border                | `border border-white/20`, `focus-within:border-white/40`              |
| Border radius         | `rounded-full`                                                        |
| Text — primary        | `text-primary-foreground` (input text)                                |
| Text — muted          | `placeholder:text-primary-foreground/50` (placeholder)                |
| Icon color            | `text-primary-foreground/60` (search icon)                            |
| Ring                  | `ring-1 ring-white/10`, `focus-within:ring-white/30`                  |
| Shadow                | `shadow-lg` (dropdown)                                                |
| Dropdown bg           | `bg-background` with `border-border`                                  |
| Dropdown close        | Click outside container → `mousedown` listener on `document`          |
| Suggestions fetch     | Lazy `onFocus` — loaded guard ensures one-time network call           |
| Navigation            | Enter, suggestion click → `router.push(\`/search?q=${query}\`)`       |

**Pattern notes:**
- Search input sits inside a rounded pill container with white/primary ghost styling.
- Dropdown results use the standard light theme (`bg-background`, `text-foreground`, `hover:bg-muted/50`).
- Empty state uses `text-muted-foreground` with a muted search icon.
- Recent searches get a `ClockIcon`, trending get a `TrendingUpIcon` in `text-primary/40`.
- Suggestion dropdown closes when clicking outside the search container ref via `mousedown` event listener (cleaned up on unmount).
- Suggestions are fetched only when the input receives focus (lazy load), not on component mount — prevents unnecessary API calls on header renders.
- `loaded` boolean guard ensures the fetch runs only once per page session.
- Navigating to search results (`/search?q=...`) preserves the input text — `setValue("")` is NOT called during navigation.
- X clear button calls `setValue("")`, sets `loaded = false`, and focuses the input — fully resets for a new search.

## Hero Carousel

File: `components/root/hero-carousel.tsx`
Last updated: 2026-06-27

| Property         | Class                                                            |
| ---------------- | ---------------------------------------------------------------- |
| Container height | `h-[260px] md:h-[380px] lg:h-[500px]`                           |
| Image — desktop  | `fill object-cover hidden lg:block`                             |
| Image — mobile   | `fill object-cover lg:hidden`                                   |
| Arrow buttons    | `rounded-full bg-black/40 backdrop-blur-sm p-2 text-white`       |
| Arrow visibility | `hidden md:block md:opacity-0 md:group-hover:opacity-100`       |
| Arrow hover      | `hover:bg-black/60 active:scale-95`                             |
| Dot indicators   | `h-2 rounded-full transition-all duration-300`                   |
| Dot — active     | `w-8 bg-primary` (pill shape)                                    |
| Dot — inactive   | `w-2.5 bg-white/50 hover:bg-white/80`                            |

**Pattern notes:**
- Uses Embla carousel directly (not the shadcn Carousel wrapper) for direct API access.
- Auto-play at 5s with a pause/resume control plus hover and focus pause.
- Arrow buttons visible only on hover on desktop; hidden on mobile (touch users rely on swipe).
- Two `fill` images per slide — mobile variant (`<lg`) shown responsively via `lg:hidden`, desktop variant (`lg+`) via `hidden lg:block`.
- Optional overlay copy, eyebrow, subtitle, and CTA render when slide content exists.
- First slide uses `priority={true}` for immediate LCP.
- Slides data include `status` and `publishAt` so scheduled visibility can be computed at runtime.

---

## Signup Page (Auth Card)

File: `app/(auth)/signup/page.tsx`
Last updated: 2026-07-07

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Card layout            | `grid-cols-1 lg:grid-cols-[1fr_1.1fr]` (identical to login page)    |
| Card container         | `rounded-[40px] border border-border bg-card shadow-xl`              |
| Brand panel            | `bg-primary text-primary-foreground` with paw-gold SVG decoration    |
| Form heading           | `text-foreground font-heading text-2xl font-bold` — "Create Account" |
| Field inputs           | `h-12 border-border bg-secondary pl-10` — same as login page         |
| Input icons            | `User`, `Mail`, `Lock` — all `size-4 text-muted-foreground`          |
| Submit button          | `h-12 w-full rounded-full text-base font-semibold shadow-md`         |
| Social buttons         | `variant="outline" h-12 rounded-full border-border text-sm font-medium` |
| Divider                | `Separator` + `text-xs text-muted-foreground`                        |
| Link to login          | `href="/login"` — "Already have an account? Sign in"                 |
| Error text             | `text-destructive text-sm`                                           |

**Pattern notes:**
- Mirrors login page exactly: same card dimensions, brand panel, form field styling, social buttons, and layout grid
- **Wrapped in `Suspense`** for `useSearchParams()` — inner form is `SignUpForm`
- **Uses `react-hook-form` + `zodResolver(signUpSchema)`** with shadcn `Form` components (FormField, FormControl, FormMessage, etc.)
- **PasswordStrength** component below password field — shows strength bar + 5-rule checklist
- **Email availability check** on blur: checks disposable domains (GitHub blocklist + npm fallback) + DNS-over-HTTPS domain validation; race-condition-safe via `useRef` tick counter
- **Google sign-in** passes `?redirectTo` as `callbackURL` if present
- **Facebook button** disabled (not implemented)
- Password toggle buttons have `aria-label` and no `tabIndex={-1}` (accessible)
- After sign-up → redirects to `/verify-email?email=...` (preserving `redirectTo`)
- Cross-links to `/login` preserve `redirectTo` param

## Verify Email Page (Auth Card)

File: `app/(auth)/verify-email/page.tsx`
Last updated: 2026-07-06

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Card layout            | `grid-cols-1 lg:grid-cols-[1fr_1.1fr]` (identical to login/signup)  |
| Card container         | `rounded-[40px] border border-border bg-card shadow-xl`              |
| Brand panel            | `bg-primary text-primary-foreground` with paw-gold SVG decoration    |
| Form heading           | `text-foreground font-heading text-2xl font-bold` — "Verify Email Address" |
| Code input boxes       | 6x `size-11 sm:size-13 rounded-xl border-border bg-secondary text-center font-heading text-xl font-bold` |
| Code input focus       | `focus:border-primary focus:ring-2 focus:ring-primary/20`            |
| Submit button          | `h-12 w-full rounded-full text-base font-semibold shadow-md` — "Verify Email" |
| Success state          | `CheckCircle2 size-14 text-green-500` + "Email Verified!" heading    |
| Resend link            | `text-sm text-muted-foreground` — "Resend code in Ns" with 30s cooldown |
| Error text             | `text-destructive text-sm`                                           |
| Link text (primary)    | `text-primary font-semibold underline-offset-4 hover:underline`      |
| Loading state          | Disabled inputs (`disabled:opacity-50`), "Verifying..." button text  |
| Missing email card     | `rounded-[40px] border border-border bg-card p-10 shadow-xl max-w-md` with `Mail` icon |

**Pattern notes:**
- Mirrors login/signup card exactly: same `grid-cols-[1fr_1.1fr]`, `rounded-[40px]`, brand panel with Logo + paw-gold SVG + dots + tagline.
- Code inputs auto-focus next on digit entry; Backspace goes to previous.
- Auto-submits when 6th digit is entered (via `setTimeout` after state update).
- Paste support: pasting "123456" fills all 6 boxes and auto-submits.
- No email param in URL → shows fallback card with "Missing email" message and sign-up link.
- `Suspense` boundary wraps inner form to support `useSearchParams()`.
- On success, shows "Redirecting..." or "Redirecting to your dashboard..." based on `redirectTo` presence before `router.push`.
- `redirectTo` validated as safe relative path before navigation.

## Login Page (Auth Card)

File: `app/(auth)/login/page.tsx`
Last updated: 2026-07-07

| Property               | Class                                                      |
| ---------------------- | ---------------------------------------------------------- |
| Card background        | `bg-card`                                                  |
| Card border            | `border-border`                                            |
| Card border radius     | `rounded-[40px]`                                           |
| Card shadow            | `shadow-xl`                                                |
| Card columns           | `grid-cols-1 lg:grid-cols-[1fr_1.1fr]`                     |
| Brand panel bg         | `bg-primary`                                               |
| Brand panel text       | `text-primary-foreground`                                  |
| Brand panel text muted | `text-primary-foreground/85` (body), `text-primary-foreground/70` (tagline) |
| Form heading           | `text-foreground font-heading text-2xl font-bold`          |
| Form subheading        | `text-muted-foreground text-sm`                            |
| Input background       | `bg-secondary`                                             |
| Input border           | `border-border`                                            |
| Input height           | `h-12`                                                     |
| Input padding          | `pl-10` (icon inset)                                       |
| Input icon             | `text-muted-foreground size-4`                             |
| Label text             | `text-foreground text-sm font-medium`                      |
| Submit button          | `h-12 w-full rounded-full text-base font-semibold shadow-md` |
| Social button          | `variant="outline" h-12 rounded-full border-border text-sm font-medium` |
| Divider text           | `text-xs text-muted-foreground`                            |
| Error text             | `text-destructive text-sm`                                 |
| Link text (primary)    | `text-primary font-medium underline-offset-4 hover:underline` |
| Link text (muted)      | `text-muted-foreground text-sm`                            |
| Brand panel dots       | `size-2 rounded-full` with opacity progression (`/40`, `/60`, `/100`) |

**Pattern notes:**
- Auth card sits centered in `min-h-screen` with `mx-auto w-full max-w-7xl`.
- Left brand panel uses primary background with no border radius on its own — the outer card handles the rounded corner.
- Inputs use `pl-10` to accommodate `size-4` icon inside a `relative` wrapper.
- All interactive form buttons use `rounded-full` (pill shape) for consistency.
- Primary CTA uses `shadow-md` for elevation; social outline buttons have no shadow.
- Forgot password and "Create one" links use `text-primary` with `hover:underline`.
- Error messages appear between the password field and submit button in `text-destructive`.
- **Wrapped in `Suspense`** for `useSearchParams()` — inner form is `LoginForm` component.
- Reads `?redirectTo` param on mount, uses it after sign-in with same-origin validation.
- "Create one" link preserves `redirectTo` param: `/signup?redirectTo=...`.

## Header — User Avatar Dropdown

File: `components/root/layout/header.tsx`
Last updated: 2026-07-22

| Property               | Class / Behavior                                                                 |
| ---------------------- | --------------------------------------------------------------------------------- |
| Trigger                | `DropdownMenuTrigger asChild` wrapping the avatar button                          |
| Avatar size            | `size-7` with `border-2 border-primary`                                           |
| Avatar image           | `AvatarImage` for user photo, `AvatarFallback` with `UserIcon`                    |
| Menu width             | `w-64`                                                                            |
| Menu background        | `bg-background` with `border-border` and `shadow-lg`                              |
| Menu padding           | `p-1`                                                                             |
| Menu text              | `text-foreground` primary, `text-muted-foreground` secondary                      |
| Identity block         | `px-2 py-2` — name `text-sm font-semibold`, email `text-xs text-muted-foreground` |
| Menu items             | Each `<DropdownMenuItem asChild>` wraps a `<Link>` with icon + label               |
| Item icons             | `size-4` lucide icon preceding label text                                         |
| Item spacing           | Default shadcn dropdown item padding (no custom override)                         |
| Logout action          | `text-destructive focus:bg-destructive/10 focus:text-destructive`                 |
| Logout flow            | Opens `ConfirmDialog` → `authClient.signOut()` → `router.push("/")`              |
| Role-based items       | `role === "admin"` → Manage Account, Dashboard, Orders, Bookings, Products, Settings |
| User items             | Manage Account, My Orders, My Wishlist, My Reviews                                 |
| Admin icon set         | `UserIcon`, `LayoutDashboardIcon`, `ShoppingCartIcon`, `CalendarCheckIcon`, `PackageIcon`, `SettingsIcon` |
| User icon set          | `UserIcon`, `ShoppingCartIcon`, `HeartIcon`, `StarIcon`                            |

**Pattern notes:**
- The avatar replaces the standalone login button only when a session exists.
- The dropdown is controlled (`open` state) so it can stay open while the pointer moves from the avatar into the menu.
- Every menu item has a leading `size-4` lucide icon — no items are text-only.
- Role is read from `session.user` at runtime via `(session.user as Record<string, unknown>).role` — Better Auth `additionalFields` are included in the session payload but TS types don't expose them.
- Admin items link to `/admin/*` routes; user items link to `/user/*` routes.
- Logout always shows at the bottom with destructive styling, separated by `<DropdownMenuSeparator />`.

## Admin Hero Section Workspace

File: `components/admin/hero-section/hero-section-workspace.tsx`
Last updated: 2026-06-27

| Property               | Class / Behavior                                                                 |
| ---------------------- | --------------------------------------------------------------------------------- |
| Layout                 | `grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]`                                  |
| Top action bar         | `flex flex-wrap items-center gap-2`                                              |
| Section title block    | `flex flex-col gap-2` with `text-2xl font-semibold tracking-tight`               |
| Slide list card        | `h-fit` with `border-b border-border` header                                      |
| Slide list rows        | `rounded-lg border px-3 py-3` with active `bg-primary/5`                          |
| Inspector card         | `Card` with `flex flex-col gap-5 p-4`                                             |
| Preview card           | `Card` with `overflow-hidden`, `grid lg:grid-cols-[1.25fr_0.75fr]`                |
| Preview mode toggle    | Desktop/Mobile `Button` pair drives preview state from the workspace                |
| Preview overlay        | `bg-gradient-to-r from-background/90 via-background/45 to-transparent`            |
| Status badges          | `Badge variant="outline"` with semantic tokens for published/draft/scheduled      |
| Reusable modules       | `hero-slide-list`, `hero-slide-editor`, `hero-slide-preview`, `hero-slide-badge`  |

**Pattern notes:**
- The page is a split-view management workspace, not a public-facing hero.
- The left column is reserved for selection and summary; the right column stacks editing and preview.
- Reusable components are split so other homepage section managers can reuse the same list/editor/preview structure later.
- The preview header buttons are stateful controls, not static labels.

## Admin Hero Section Preview Mode

File: `components/admin/hero-section/hero-slide-preview.tsx`
Last updated: 2026-06-27

| Property               | Class / Behavior                                                                 |
| ---------------------- | --------------------------------------------------------------------------------- |
| Mode control           | `previewMode: "desktop" | "mobile"` passed from the workspace                    |
| Toggle buttons         | `Button variant={active ? "default" : "outline"} size="sm"`                      |
| Active image           | Desktop or mobile image selected from the active mode                             |
| Shared details         | Link, asset paths, and settings badges stay visible in both modes                  |

**Pattern notes:**
- The preview is intentionally single-mode at a time so the inspector stays focused.
- The toggle matches the public responsive asset split instead of showing both breakpoints together.

## Admin Hero Slide List

File: `components/admin/hero-section/hero-slide-list.tsx`
Last updated: 2026-06-27

| Property               | Class / Behavior                                                                 |
| ---------------------- | --------------------------------------------------------------------------------- |
| Row container          | `flex w-full items-center gap-3 rounded-lg border px-3 py-3 text-left`            |
| Active state           | `border-primary bg-primary/5`                                                    |
| Drag handle            | `size-9 rounded-md bg-muted text-muted-foreground` with `GripVerticalIcon`       |
| Status pill            | `HeroSlideBadge` beside the slide title                                           |
| Sequence marker        | `rounded-full border border-border px-2 py-0.5 text-xs font-medium`               |

**Pattern notes:**
- The list now reflects only saved slides from the data layer.
- The right-side marker is a simple `#N` sequence label instead of an image-count cue.

## Admin Hero Section Image Upload Field

File: `components/admin/hero-section/hero-image-upload-field.tsx`
Last updated: 2026-06-27

| Property               | Class / Behavior                                                                 |
| ---------------------- | --------------------------------------------------------------------------------- |
| Container              | `rounded-lg border border-border p-3`                                             |
| Primary action         | `Button variant="outline"` with file picker trigger                               |
| Secondary action       | `Button variant="ghost"` to clear the current path                                |
| Current value          | Read-only `Input` showing the stored asset path                                   |
| Status text            | `text-xs text-muted-foreground` for upload / replace guidance                     |
| File input             | Hidden `input type="file"` accepts `image/png,image/jpeg,image/webp`             |

**Pattern notes:**
- The field uploads a new file, then replaces the stored image path only after success.
- The helper reuses the existing `lib/upload.ts` replacement behavior so the previous file is removed when appropriate.
- The old path stays visible so editors can see what will be replaced before they pick a new file.

## Hero Carousel Storefront Wiring

File: `components/root/hero-carousel.tsx`
Last updated: 2026-06-27

| Property               | Class / Behavior                                                                 |
| ---------------------- | --------------------------------------------------------------------------------- |
| Carousel engine        | `useEmblaCarousel({ loop: settings.loop })`                                       |
| Autoplay               | `setInterval` driven by `settings.intervalMs` when enabled                        |
| Arrow controls         | `Button size="icon"` with hover-reveal styling from the public hero pattern        |
| Pagination dots        | Optional bottom-center buttons tied to `emblaApi.scrollTo(index)`                 |
| Responsive images      | Mobile image on `<lg`, desktop image on `lg+`                                     |
| Content treatment      | Dark editorial gradient overlay with white text and a compact CTA block            |

**Pattern notes:**
- Public hero behavior now matches the admin settings dialog.
- Slide visibility still honors published, draft, and scheduled state from the data layer.
- The hero no longer uses the washed-out white card treatment; copy sits on top of a darker overlay for contrast.

## Admin Category Tree

Files: `components/admin/category/category-tree.tsx`
Last updated: 2026-06-28

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Tree row container     | `rounded-lg border bg-card px-3 py-2.5`                              |
| Tree row hover         | `hover:bg-muted/30`                                                  |
| Tree row selected      | `border-primary/50 bg-muted/50`                                      |
| Row text — primary     | `text-sm font-medium text-foreground` (active category name)         |
| Row text — muted       | `text-sm font-medium text-muted-foreground line-through` (inactive)  |
| Row text — slug        | `text-[11px] text-muted-foreground/60`                               |
| Indentation            | `ml-6 border-l border-border pl-3` per depth level                   |
| Expand/collapse        | `CollapsibleTrigger` with `ChevronRightIcon`, rotates 90° on open    |
| Action menu trigger    | `DropdownMenuTrigger` with `EllipsisIcon`, `opacity-0 group-hover:opacity-100 group-focus-within:opacity-100` |
| Action menu            | `DropdownMenuContent align="end" w-44`                               |
| Nesting                | Recursive `CategoryTree` component, depth increments via prop        |
| Empty state            | Centered text: `text-sm text-muted-foreground` + `text-xs` subtitle  |
| Select callback        | `onSelect?: (category: CategoryNode) => void` — click to select      |
| Selected prop          | `selectedId?: string` — highlights the matching node                 |
| Keyboard              | `role="button"`, `tabIndex={0}`, `onKeyDown` for Enter/Space         |
| Make visible callback | `onToggleActive?: (category: CategoryNode) => void` — direct toggle  |

**Pattern notes:**
- Rows are full-width with actions revealed on hover to keep the tree clean.
- Clicking a row calls `onSelect`; clicking chevron stops propagation so it only toggles collapse.
- Selected row gets `border-primary/50 bg-muted/50` to visually indicate the active category.
- The expand chevron rotates via `data-[state=open]:[&_svg]:rotate-90` on `CollapsibleTrigger`.
- The slug label (`/{slug}`) is hidden on mobile via `hidden md:inline`.
- Delete action in the dropdown sets a `deleteTarget` state that opens a confirmation dialog in the workspace — the actual delete call happens from the dialog, not the tree.
- Items with children show a count and the delete button is disabled in the confirmation dialog.
- The tree is built from `CategoryNode[]` with a `children` array — no flat list conversion needed.
- Rows have full keyboard accessibility: `role="button"`, `tabIndex={0}`, Enter/Space to select.
- Dropdown button visible on both hover and keyboard focus via `group-focus-within:opacity-100`.
- "Make visible" calls `onToggleActive(node)` — a server action that directly sets `isActive: true` — instead of opening the editor.

## Admin Category Editor Panel

File: `components/admin/category/category-editor-panel.tsx`
Last updated: 2026-06-29

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Panel container        | `Card` with `CardHeader border-b border-border` + `CardContent`      |
| Panel title            | `CardTitle text-base` — "Category details"                           |
| Panel subtitle         | `text-sm text-muted-foreground` — hints at editable fields           |
| Form layout            | `flex flex-col gap-5 p-4`                                            |
| 2-column fields        | `grid gap-4 md:grid-cols-2` for name + slug                          |
| Field label            | `text-sm font-medium text-foreground` with leading icon              |
| Description            | `Textarea` with `min-h-24`                                           |
| Active toggle          | `Switch` with `Label` in a `rounded-lg border border-border p-3` row |
| Show on home toggle    | `Switch` with `Label` in a separate `rounded-lg border border-border p-3` row below Active |
| Save button            | Primary `Button` with `CheckIcon` — "Save changes"                   |
| Add subcategory button | `Button variant="outline"` with `PlusIcon`                           |
| Delete button          | `Button variant="ghost"` wrapped in `ConfirmDeleteDialog`            |

**Pattern notes:**
- Exactly mirrors `HeroSlideEditor` visual structure: Card header with border-bottom, content with gap-5 p-4.
- Field layout uses `<label>` wrapping `<span>` icon + text + `<Input>` pattern from hero section.
- Active toggle uses the same `rounded-lg border border-border p-3` card-style row as the hero section's status select.
- Delete uses `ConfirmDeleteDialog` wrapper (matching hero section pattern), not a standalone Dialog.
- Props pass through `saving` and `deleting` loading states to disable buttons during mutations.
- Image upload toast says "Image uploaded — save to persist" / "Image removed — save to persist" to distinguish draft state from saved.
- `slugManuallyEdited` ref initializes on mount and category switch via `useEffect` — if the current slug already differs from `slugify(name)`, the ref is set to `true` to prevent auto-overwrite.

## Admin Category Workspace

File: `components/admin/category/category-workspace.tsx`
Last updated: 2026-07-11

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Page layout            | `flex flex-col gap-6` (same as hero section workspace)               |
| Page header            | `h1 text-2xl font-semibold tracking-tight text-foreground` + `text-sm text-muted-foreground` |
| Header actions         | `Button` with `PlusIcon` — "Add category"                            |
| Split grid             | `xl:grid-cols-[380px_minmax(0,1fr)] gap-6` (matches hero section)   |
| Left panel             | `div.flex.flex-col.gap-4` wrapping `Card` + `<Pagination>`          |
| Tree card              | `h-fit` with tree + summary stats footer                             |
| Summary stats          | `grid grid-cols-2 gap-3` — Active / Total (server-computed aggregates) |
| Pagination             | `<Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />` below tree card |
| Right panel            | `CategoryEditorPanel` when selected, empty state card otherwise      |
| Create dialog          | `DialogContent` with name, slug, description, active toggle fields  |
| State management       | `useState` for selectedCategory + draft, `useTransition` for saving |
| Empty state (right)    | "No category selected" prompt inside a Card                          |
| Page navigation        | `router.push("/admin/categories?page=N")` — URL-driven, `searchParams` |

**Pattern notes:**
- Exactly mirrors `HeroSectionWorkspace` layout: top header row, split grid below, tree card on left, editor panel on right.
- Create uses a Dialog (not inline) because tree nodes need name + slug upfront; subsequent edits happen in the inline panel.
- Saving calls `router.refresh()` after mutation to re-fetch the tree from the server component.
- The `draft` state tracks the currently-editing category copy (immutable updates via spread) until saved.
- Editor panel has `key={selectedCategory.id}` to force remount on category switch — ensures slug edit ref resets.
- Delete uses `ConfirmDeleteDialog` inside the editor panel (matching hero section pattern), AND a separate confirmation dialog for tree dropdown deletes.
- Tree delete flow: click "Delete" in dropdown → sets `deleteTarget` state → confirmation dialog opens → `handleTreeDelete` runs the action.
- Error handling shows the real server action error message (e.g. duplicate slug) instead of a generic "Could not create category".
- `handleCreate`, `handleSave`, `handleDelete` capture values before `startTransition` to avoid stale closures.
- `handleDelete` and `handleTreeDelete` return `Promise<void>` that resolves only after the `startTransition` callback completes — prevents `ConfirmDeleteDialog` from closing before the async work finishes.
- `handleToggleActive` is a separate callback passed as `onToggleActive` to the tree — calls `updateCategory(id, { isActive: true })` directly without opening the editor.

## Admin Brand Workspace

File: `components/admin/brands/brand-workspace.tsx`
Last updated: 2026-07-11

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Page layout            | `flex flex-col gap-6` (matches admin workspace pattern)              |
| Page header            | `h1 text-2xl font-semibold tracking-tight text-foreground` + `text-sm text-muted-foreground` |
| Header actions         | `Button` with `PlusIcon` — "Add brand"                              |
| Split grid             | `xl:grid-cols-[380px_minmax(0,1fr)] gap-6` (matches hero/category) |
| Left panel             | `div.flex.flex-col.gap-4` wrapping `Card` + `<Pagination>`          |
| List card              | `h-fit` with `border-b border-border` header, `{total} total` count |
| List row               | `rounded-lg border px-3 py-2.5` with `hover:bg-muted/30`           |
| List row selected      | `border-primary/50 bg-muted/50`                                     |
| List row text          | `text-sm font-medium` (name), `text-[11px] text-muted-foreground/60` (slug) |
| Pagination             | `<Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />` below list card |
| Right panel            | `BrandEditorPanel` when selected, empty state card otherwise        |
| Create dialog          | `DialogContent` with name, slug, description, active toggle fields  |
| State management       | `useState` for selectedBrand + draft, `useTransition` for saving    |
| Empty state (right)    | "No brand selected" prompt inside a Card                            |
| Active indicator       | `CircleCheckIcon size-3.5 text-primary` / `CircleXIcon size-3.5 text-muted-foreground/40` |
| Page navigation        | `router.push("/admin/brands?page=N")` — URL-driven, `searchParams` |

**Pattern notes:**
- Exactly mirrors `CategoryWorkspace` and `HeroSectionWorkspace` layout: top header row, split grid below, list card on left, editor panel on right.
- Brands are flat (no hierarchy) so the left panel uses a simple list instead of a tree.
- Create uses a Dialog (matching category create dialog pattern) with auto-slug generation.
- Saving calls `router.refresh()` after mutation to re-fetch brands from the server component.
- The `draft` state tracks the currently-editing brand copy (immutable updates via spread) until saved.
- Editor panel has `key={selectedBrand.id}` to force remount on brand switch — ensures slug edit ref resets.
- `handleDelete` returns `Promise<void>` that resolves only after the `startTransition` callback completes — prevents `ConfirmDeleteDialog` from closing before the async work finishes.

## Admin Brand Editor Panel

File: `components/admin/brands/brand-editor-panel.tsx`
Last updated: 2026-06-28

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Panel container        | `Card` with `CardHeader border-b border-border` + `CardContent`      |
| Panel title            | `CardTitle text-base` — "Brand details"                              |
| Panel subtitle         | `text-sm text-muted-foreground` — hints at editable fields           |
| Form layout            | `flex flex-col gap-5 p-4`                                            |
| 2-column fields        | `grid gap-4 md:grid-cols-2` for name + slug                          |
| Field label            | `text-sm font-medium text-foreground` with leading icon              |
| Description            | `Textarea` with `min-h-24`                                           |
| Logo field             | `BrandLogoField` — upload/remove buttons + read-only path input      |
| Website field          | `Input` with `GlobeIcon`, placeholder "https://example.com"          |
| Active toggle          | `Switch` with description in a `rounded-lg border border-border p-3` row |
| Save button            | Primary `Button` with `CheckIcon` — "Save changes"                   |
| Delete button          | `Button variant="ghost"` wrapped in `ConfirmDeleteDialog`            |

**Pattern notes:**
- Exactly mirrors `CategoryEditorPanel` visual structure: Card header with border-bottom, content with gap-5 p-4.
- Field layout uses `<label>` wrapping `<span>` icon + text + `<Input>` pattern.
- Active toggle uses the same `rounded-lg border border-border p-3` card-style row.
- Delete uses `ConfirmDeleteDialog` wrapper (matching hero section pattern), not a standalone Dialog.
- Logo field reuses `uploadImage()` via a thin `uploadBrandLogo` wrapper action.
- Logo upload toast says "Logo uploaded — save to persist" / "Logo removed — save to persist" to distinguish draft from saved.
- `slugManuallyEdited` ref initializes on mount and brand switch via `useEffect` — if the current slug already differs from `slugify(name)`, the ref is set to `true` to prevent auto-overwrite.
- Brand logo field is identical in structure to `HeroImageUploadField` and `CategoryImageField`.

## Admin Brand Server Actions

File: `actions/brands.ts`
Last updated: 2026-06-28

| Property               | Behavior                                                             |
| ---------------------- | -------------------------------------------------------------------- |
| Auth guard             | `requireAdmin()` helper checks session role before every action      |
| Create                 | `createBrand(input)` — pre-checks slug uniqueness, inserts with `randomUUID`, returns created |
| Update                 | `updateBrand(id, input)` — pre-checks slug uniqueness (exclude self), partial update via spread |
| Delete                 | `deleteBrand(id)` — no child guard (FK is `set null`)                |
| Upload wrapper         | `uploadBrandLogo(file, oldPath, subfolder)` — thin wrapper around `uploadImage()` |
| Revalidation           | `revalidatePath("/admin/brands")` + `revalidateTag("brands", "max")` after every mutation |

**Pattern notes:**
- Create/Update run a `SELECT` first to check for duplicate slugs before attempting the DB insert.
- All DB operations wrapped in try-catch — errors return `{ success: false, message }` instead of throwing a 500.
- Update uses spread with `...(field !== undefined)` to support partial updates without overwriting nulls.
- All actions return `{ success, ... }` shape for consistent client-side handling.
- `revalidateTag` uses `"max"` profile; `revalidatePath` handles the admin page refresh.
- `requireAdmin()` calls `auth.api.getSession()` with headers.
- No delete guard needed — `brand.productId` FK uses `onDelete: "set null"`, so deleting a brand is safe.

File: `actions/category.ts`
Last updated: 2026-06-29

| Property               | Behavior                                                             |
| ---------------------- | -------------------------------------------------------------------- |
| Auth guard             | `requireAdmin()` helper checks session role before every action      |
| Create                 | `createCategory(input)` — pre-checks slug uniqueness, inserts with `randomUUID`, returns created |
| Update                 | `updateCategory(id, input)` — pre-checks slug uniqueness, cycle detection on parentId, partial update via spread |
| Delete                 | `deleteCategory(id)` — checks for children first, rejects if exists  |
| Revalidation           | `revalidatePath("/admin/categories")` + `revalidateTag("categories", "max")` after every mutation |

**Pattern notes:**
- Create/Update run a `SELECT` first to check for duplicate slugs (exact match for create, exclude self for update) before attempting the DB insert.
- All DB operations wrapped in try-catch — errors return `{ success: false, message }` instead of throwing a 500.
- Delete guard returns `{ success: false, message }` instead of throwing for child categories.
- Update uses spread with `...(field !== undefined)` to support partial updates without overwriting nulls.
- All actions return `{ success, ... }` shape for consistent client-side handling.
- `revalidateTag` uses `"max"` profile for stale-while-revalidate semantics; `revalidatePath` handles the admin page refresh.
- `requireAdmin()` calls `auth.api.getSession()` and returns `{ success: false, message: "Unauthorized" }` if role is not "admin".
- `updateCategory` detects cycles: rejects if `parentId` matches the category itself or any of its recursive descendants (using `getDescendantIds()`).

---

## Public Hot Picks Section — Grid + Paginated "View More"

File: `components/root/hot-picks-section.tsx`
Last updated: 2026-07-09

| Property              | Class / Behavior                                                      |
| --------------------- | --------------------------------------------------------------------- |
| Component type        | `"use client"` — stateful (`items`, `page`, `loadingMore`, `hasMore`) |
| Section container     | `mx-auto max-w-7xl px-4 pt-14 md:pt-16`                              |
| Title                 | `text-xl font-bold text-foreground md:text-2xl`                      |
| Header row            | `flex items-center justify-between` — title left, "View all" right    |
| "View all" link       | Link to `/shop`, `flex items-center gap-1 text-sm font-medium text-primary hover:text-primary/80` + `ArrowRightIcon size-4` |
| Product grid          | `grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5`               |
| Product cards         | `<ProductCard>` rendered directly in grid (no wrapper)                |
| "View more" container | `flex justify-center pt-8` — centered below grid                      |
| "View more" button    | shadcn `<Button>` with `Loader2Icon` spinner when loading             |
| Empty state           | Returns `null` when `items.length === 0`                              |

**Pattern notes:**
- Desktop: 5 columns → page 1 (10 items) = 2 rows of 5; each "View more" click appends 10 more (2 more rows)
- Server action `getHotPicksPage` called with `{ page, pageSize: 10 }` — appends results on each click
- No horizontal scroll — CSS grid handles layout responsively
- "View more" hidden when `hasMore === false`; spinner replaces text while loading
- "View all → /shop" always visible in header (separate purpose: full catalogue)
- Initial data passed as server props; subsequent pages fetched client-side

## Admin Navigation Workspace

File: `components/admin/navigation/nav-workspace.tsx`
Last updated: 2026-07-11

| Property              | Class / Behavior                                                      |
| --------------------- | --------------------------------------------------------------------- |
| Layout                | Split-view: `xl:grid-cols-[380px_minmax(0,1fr)]` (same as Category Workspace) |
| Left panel            | `Card` with expandable top-level items and nested children             |
| Selected state        | `bg-primary/10 text-primary font-medium`                              |
| Hover state           | `hover:bg-muted/50`                                                    |
| Children              | Indented with `ml-7 border-l border-border pl-2`                      |
| Child badges          | `Badge variant="outline"` for column group, `Badge variant="default"` for item badge |
| Inactive indicator    | `EyeOffIcon size-3.5 text-muted-foreground/50`                        |
| Empty state           | "No nav items yet" with `npm run db:seed:nav` code snippet             |
| Delete dialog         | Raw `Dialog` (not `ConfirmDeleteDialog`) with fresh `countNavItemChildren` |
| Link type icons       | `LayersIcon` (category), `LinkIcon` (page), `GlobeIcon` (external)   |

**Pattern notes:**
- Expand/collapse uses `Set<string>` state; selected item is `AdminNavItem | null`.
- Delete dialog shows child count warning when top-level item has children (cascade delete).
- Child items open via `editChildTarget` state (not by selecting the parent). `editingItem` is built from `editChildTarget.child` with `parentId` injected from parent — NOT from `editChildTarget.parent` which would show parent data.
- **"Add item" button** is in the page header (top-right end of `justify-between` row). Opens `NavItemCreateDialog` with `parentId: null` (top-level). Auto-selects after creation.
- **"Add sub-item" button** opens `NavItemCreateDialog` with `parentId: selectedItem.id` (child of current item).
- `handleSaveItem` resolves target via `editChildTarget?.child.id ?? editTarget?.id ?? selectedItem?.id` (child id takes priority). After save, optimistic refresh sets `selectedItem`/`editChildTarget` from `result.navItem` and calls `router.refresh()`.
- Active toggle is rendered inside `NavItemFormFields` when `isTopLevel` is true — not a separate action. Toggle + Save = full save via `handleSaveItem` → `updateNavItem`.

## Admin Navigation Editor Panel

File: `components/admin/navigation/nav-editor-panel.tsx`
Last updated: 2026-07-11

| Property              | Class / Behavior                                                      |
| --------------------- | --------------------------------------------------------------------- |
| Form library          | `react-hook-form` + `zodResolver(navItemSchema)` (same as all admin editors) |
| Form fields           | Delegated to shared `<NavItemFormFields>` component                    |
| Column group          | Text Input (always visible, groups children under a heading)           |
| Badge                 | Text Input with `maxLength={20}`                                      |
| Save button           | `Button` with `CheckIcon` + "Saving..." state                          |
| Delete button         | `ConfirmDeleteDialog` with `Trash2Icon` + "text-destructive" ghost     |
| Move up/down          | `Button variant="outline" size="icon"` with `ArrowUpIcon`/`ArrowDownIcon` |
| Back button           | `Button variant="ghost" size="sm"` (visible when editing child items)  |

**Pattern notes:**
- Uses `FormProvider` from shadcn — no `<form>` element, no native submit interference.
- All field rendering is delegated to `NavItemFormFields` (shared with create dialog).

## Product Reviews Section

File: `components/root/product-reviews-section.tsx`
Last updated: 2026-07-29

| Property               | Class / Behavior                                                      |
| ---------------------- | --------------------------------------------------------------------- |
| Component type         | `"use client"` — manages local pending review state                   |
| Pending reviews        | `pendingReviews` state tracks newly created reviews not yet in server  |
| Display merge          | Filters out pending IDs already present in server `reviews` prop       |
| Summary merge          | Pending reviews' ratings are folded into `displaySummary`             |
| handleRefresh          | Calls `router.refresh()` to re-fetch server data after save           |
| handleCreated          | Appends to `pendingReviews` + sets `pendingUserReview`                |
| Renders                | `<ProductReviews>` with merged `displaySummary`, `displayReviews`, `displayUserReview` |

**Pattern notes:**
- Server-passed `reviews` prop is memoized into `serverKeys` Set for O(1) dedup lookups.
- Pending reviews that arrive on server (via refresh) naturally drop out of display because the server key now matches.
- `handleRefresh` triggers `router.refresh()` which re-renders the parent server component, fetching fresh data.

## Product Reviews (Display Component)

File: `components/root/product-reviews.tsx`
Last updated: 2026-07-29

| Property               | Class / Behavior                                                      |
| ---------------------- | --------------------------------------------------------------------- |
| Component type         | Client component — renders review list + form                         |
| Props                  | `productId`, `summary`, `reviews`, `userReview`, `canReview`, `onRefresh`, `onCreated` |
| Empty state            | "No reviews yet. Be the first to share your thoughts!"                |
| User review            | Shown as the first item in the list (via `ReviewForm` at top)         |
| Review card            | Avatar initial, author name, relative date, star rating, title, body, images |

**Pattern notes:**
- `onRefresh` is called after any save operation to signal parent to re-fetch.
- `onCreated` receives the new review item for optimistic insertion.
- Images are rendered as `80px` thumbnails in a flex-wrap row.
- Uses `REVIEWS_SECTION_ID` from `@/lib/product-reviews-data` for scroll anchoring.

## Admin Navigation Form Fields

File: `components/admin/navigation/nav-item-form-fields.tsx`
Last updated: 2026-07-11

| Property              | Class / Behavior                                                      |
| --------------------- | --------------------------------------------------------------------- |
| Shared component      | Used by both `NavEditorPanel` and `NavItemCreateDialog`                |
| Props                 | `form: UseFormReturn`, `categories: CategoryFlat[]`, `isTopLevel: boolean` |
| Fields                | label, linkType (with cross-field clearing), categoryId, customUrl, columnGroup, badge, isActive |
| LinkType cross-field  | `onValueChange` clears incompatible field: category → clears `customUrl`; page/external → clears `categoryId` |
| Active toggle         | Only shown when `isTopLevel` is true                                   |

## Admin Navigation Create Dialog

File: `components/admin/navigation/nav-item-create-dialog.tsx`
Last updated: 2026-07-11

| Property              | Class / Behavior                                                      |
| --------------------- | --------------------------------------------------------------------- |
| Triggered by          | "Add item" button (parentId: null) or "Add sub-item" button (parentId: selected item id) |
| Form fields           | All fields via `<NavItemFormFields>` (label, linkType, category/url, columnGroup, badge, isActive) |
| Form defaults         | label: "", linkType: "page", customUrl: "", columnGroup: "", badge: "", isActive: true |
| Validation            | `navItemSchema` via `zodResolver` — shows inline `FormMessage` errors |
| Actions               | "Add" (submit form → `createNavItem` → auto-select top-level / refresh for sub-item → close dialog) |
| Cancel                | Closes dialog + resets form                                            |
| Dialog                | shadcn `Dialog` with `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogFooter` |

## Admin Navigation Server Actions

File: `actions/navigation.ts`
Last updated: 2026-07-11

| Property               | Behavior                                                             |
| ---------------------- | -------------------------------------------------------------------- |
| Auth guard             | `requireAdmin()` helper checks session role before every action      |
| Create                 | `createNavItem(input)` — validates with `navItemSchema`; parent-level guard (max 1 level deep); position = max(siblings)+1 |
| Update                 | `updateNavItem(id, input)` — merges with existing; full `navItemSchema.safeParse` on merged; server-side nulls irrelevant field by linkType. Child edits allowed (no `existing.parentId` guard) |
| Delete                 | `deleteNavItem(id)` — cascades to children via FK `ON DELETE CASCADE` |
| Reorder                | `reorderNavItems(parentId, orderedIds)` — `db.transaction`, scoped by `isNull(parentId)` for top-level |
| Toggle active          | `toggleNavItemActive(id, isActive)` — flips only that row (children unaffected). No longer used directly by UI; active toggle is part of form save via `updateNavItem` |
| Count children         | `countNavItemChildren(id)` — fresh count for delete confirmation dialog |
| Revalidation           | `revalidateTag("navigation", "max")` after every mutation             |

## Admin Navigation Seed

File: `db/seed/nav-item-seed.ts`
Last updated: 2026-07-11

| Property               | Behavior                                                             |
| ---------------------- | -------------------------------------------------------------------- |
| Idempotent             | Checks `count()` on `nav_item` — skips if any rows exist             |
| Source                 | Queries category tree from DB (not hardcoded)                         |
| Structure              | "Shop" page item (position 0) + root categories as top-level category items |
| Children               | Leaf sub-subcategories grouped by subcategory name as `columnGroup`; subcategories without leaves become self-link children |
| Run command            | `npm run db:seed:nav`                                                 |

## Admin Marketing Workspace

File: `components/admin/marketing/marketing-workspace.tsx`
Last updated: 2026-07-29

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Page layout            | `space-y-6` (matches admin workspace pattern)                        |
| Page header            | `text-2xl font-semibold tracking-tight`                              |
| Compose card           | `Card` with `space-y-4` content — subject input + RichTextEditor     |
| Rich text editor       | `<RichTextEditor>` with `min-h-48` (Tiptap, already registered)      |
| Send bar               | `rounded-lg border bg-muted/30 p-4` — recipient count + Send button  |
| Send button            | `ConfirmDialog` with `confirmVariant="default"` (not destructive)    |
| Result card            | `flex flex-wrap gap-4` stat cards: green (`CheckCircle2`), red (`AlertCircle`), muted (`Send`) |
| Stat card              | `rounded-lg border bg-card p-4` with icon + value + label            |
| Stat value             | `text-2xl font-bold`                                                 |
| Stat label             | `text-xs text-muted-foreground`                                      |
| History card           | `Card` with `Table` — Sent At, Subject (truncated), Recipients, Succeeded, Failed |
| History empty state    | `text-sm text-muted-foreground` centered                             |
| Failure badge          | `Badge variant="outline" bg-red-50 text-red-700`                     |
| Success badge          | `Badge variant="outline" bg-green-50 text-green-700`                 |
| State management       | `useState` for subject/body/result, `useTransition` for send loading |
| After send             | `toast.success()`, `router.refresh()`, clears form, shows result     |

**Pattern notes:**
- Compose + Result + History are stacked vertically (not split-view), matching the sequential workflow.
- Send is guarded by `ConfirmDialog` with non-destructive styling — matches admin confirmation pattern but for non-delete actions.
- Result stat cards use semantic colors: green for success, red only when failures > 0 (conditional render).
- History table reuses the `Table` component with `truncate` on subject text and `whitespace-nowrap` on date column.
- Badge colors for success/failure match the stat card semantics: green-50/700 for success, red-50/700 for failure.

## Admin Header NavUser

File: `components/admin/layout/nav-user.tsx`, `components/admin/layout/header.tsx`
Last updated: 2026-07-29

| Property               | Class / Behavior                                                      |
| ---------------------- | --------------------------------------------------------------------- |
| Component type         | `"use client"` — uses `useSession()` for user data                     |
| Header layout          | `flex flex-1 items-center gap-2 px-4` — trigger, separator, breadcrumb, `ml-auto` pushes NavUser right |
| Header bg              | `bg-sidebar` (matches sidebar color scheme)                           |
| Avatar trigger         | `Button variant="ghost" size="icon"` with `h-8 w-8 rounded-full`      |
| Avatar container       | `Avatar h-8 w-8`                                                      |
| Avatar fallback        | `bg-primary text-primary-foreground` — first letter of user name (`charAt(0).toUpperCase()`) |
| Dropdown side          | `side="bottom"` (opens downward from header)                          |
| Dropdown items         | Same as sidebar variant: Upgrade to Pro, Account, Billing, Notifications, Logout |
| Sidebar variant        | Wraps in `SidebarMenu`/`SidebarMenuButton`, shows name+email+chevron  |
| Sidebar dropdown       | `side={isMobile ? "bottom" : "right"}` (opens to right on desktop)    |
| ConfirmDialog          | `ConfirmDialog` with "Log out" on both variants                        |

**Pattern notes:**
- Two `variant` modes: `"header"` (avatar-only button) and `"sidebar"` (full-width row with name/email/chevron) — dropdown content is shared.
- Avatar fallback styling (`bg-primary text-primary-foreground`) is consistent across both variants and the dropdown preview inside the menu.
- The header variant has no sidebar dependency (`useSidebar()` only called in sidebar variant).
- Logout flow unchanged: `authClient.signOut()` → `router.push("/")`.

## Admin Data Table Pattern

Files: `components/admin/bookings/bookings-workspace.tsx`, `components/admin/shipping/shipping-workspace.tsx`
Last updated: 2026-07-22

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Page layout            | `flex flex-col gap-6`                                                |
| Page header            | `text-2xl font-semibold tracking-tight text-foreground` + `text-sm text-muted-foreground` |
| Header actions         | `Button` with `PlusIcon` (icon + label pattern)                      |
| Table card             | `rounded-xl border border-border bg-card p-6`                        |
| Card header            | `flex items-center justify-between` — title/subtitle left, action right |
| Card separator         | `<Separator className="my-4" />` between header and table            |
| Table wrapper          | `overflow-x-auto`                                                    |
| Table                  | `w-full text-sm`                                                     |
| Table head row         | `border-b border-border bg-muted/30`                                 |
| Table head cell        | `px-3 py-2 text-left font-medium text-muted-foreground` (last col: `text-right`) |
| Table body row         | `border-b border-border last:border-0`                               |
| Table body cell        | `px-3 py-2` (primary text: `text-foreground`, secondary: `text-muted-foreground`) |
| Primary cell text      | `font-medium text-foreground`                                        |
| Secondary cell text    | `text-muted-foreground` or `text-xs text-muted-foreground`           |
| Status badge           | `Badge variant="default"` (active) / `variant="outline"` (inactive)  |
| Action column          | `<div className="flex items-center justify-end gap-1">`              |
| Action icon button     | `Button variant="ghost" size="icon"` with `size-4` lucide icon      |
| Destructive action     | `Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"` |
| Delete wrapper         | `<ConfirmDeleteDialog itemLabel="...">` wrapping the trash icon button |
| Toggle action          | `Switch size="sm"` inline in action column                           |
| Empty state            | `py-8 text-center text-sm text-muted-foreground`                     |
| Pagination             | `<Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />` below table, inside the card, `mt-4` |
| Pagination component   | `components/ui/pagination.tsx` — Previous/page numbers/Next, `size="sm"`, `min-w-9` on page buttons |
| Page navigation        | URL-driven: `router.push("/admin/<section>?page=N")`                 |

**Pattern notes:**
- Every admin list page uses this same raw HTML `<table>` pattern — NOT TanStack Table or shadcn DataTable.
- Table sits inside a `rounded-xl border border-border bg-card p-6` card container.
- Separator divides the card header (title + action) from the table content.
- All mutations use `router.refresh()` after server action — NOT `window.location.reload()`.
- Delete always uses `ConfirmDeleteDialog` (shadcn Dialog), NOT `window.confirm()`.
- Icon buttons use `variant="ghost" size="icon"` with `size-4` lucide icons — no text labels.
- Destructive actions use `text-destructive hover:text-destructive` on the ghost button.
- Pagination is server-side: page changes push URL params, server component re-fetches, workspace receives new props.

## Admin Settings Card Pattern

Files: `components/admin/shipping/shipping-workspace.tsx`
Last updated: 2026-07-22

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Card container         | `rounded-xl border border-border bg-card p-6`                        |
| Card title             | `text-lg font-semibold text-foreground`                              |
| Card subtitle          | `mt-1 text-sm text-muted-foreground`                                 |
| Form layout            | `mt-4 flex items-end gap-4`                                          |
| Input wrapper          | `max-w-xs flex-1`                                                    |
| Input label            | `text-sm font-medium text-foreground`                                |
| Input                  | Standard shadcn `Input` with `mt-1`                                  |
| Save button            | `Button` (default variant), disabled when no change or pending       |

**Pattern notes:**
- Settings cards sit above table cards in the same `flex flex-col gap-6` page layout.
- Use `flex items-end gap-4` for inline save layout (input + button on same row).
- Disabled state: `disabled={isPending || value === original}` — prevents redundant saves.

File: `components/admin/hot-picks/hot-picks-workspace.tsx`
Last updated: 2026-07-09

| Property              | Class / Behavior                                                      |
| --------------------- | --------------------------------------------------------------------- |
| Page type             | Server-rendered with `searchParams` (Next 16 `Promise`); URL drives page |
| Page size             | 10 per page (hardcoded in `getHotPicksManager` call)                  |
| Pagination nav        | Centered Previous / page numbers (up to 5) / Next, below the manual table |
| Page buttons          | `Button variant={p === page ? "default" : "outline"} size="sm" min-w-9` |
| Empty state           | Rendered when `total === 0` (no picks at all)                         |
| Curated table         | `rounded-lg border border-border` Table with Order, Product, Status, Actions |
| Position display      | `pageStart + index + 1` — absolute rank across all pages (derived from `allIds`) |

**Pattern notes:**
- Page driven by `?page=N` in URL; `page` read client-side via `useSearchParams()`, navigation via `router.push("/admin/hot-picks?page=N")`.
- Full ordered id list (`allIds`) passed from server for correct reorder across pages — move up/down finds the pick in `allIds`, swaps neighbors, calls `reorderHotPicks(all)`.
- `existingProductIds` uses the full `allProductIds` set (not just current page) so Add dialog excludes already-picked products everywhere.
- Label state initialized from a canonical `label` prop (not `picks[0]`); `handleLabelSave` uses `firstPickId`.
- `router.refresh()` called after every mutation (toggle, remove, reorder, add, label save) to keep the paginated list in sync.

### Admin Hot Picks — Auto Best-Sellers Section

| Property              | Class / Behavior                                                      |
| --------------------- | --------------------------------------------------------------------- |
| Section title         | `text-lg font-semibold tracking-tight text-foreground` — "Best sellers this week" |
| Section description   | `text-sm text-muted-foreground` — explains auto-population            |
| Container             | `rounded-lg border border-border` (Table wrapper)                     |
| Auto badge            | `Badge variant="outline" className="border-primary/30 text-primary"` — "Auto" |
| Sales column          | `text-sm text-muted-foreground` — "Sold N this week"                  |
| Product cell          | Same pattern as curated table: image (size-10, rounded-md bg-muted), name, brand |

**Pattern notes:**
- Read-only table (no reorder, no hide/show, no delete), not paginated (small reference list)
- Products are the top 8 sellers from confirmed orders in the last 7 days, deduped against all manual picks
- Weekly sold count from `order_item.quantity` SUM grouped by `productId`

## Admin Hero Carousel Data Layer

Files: `db/schema/hero-carousel-schema.ts`, `db/query/hero-carousel.ts`, `actions/hero-carousel.ts`
Last updated: 2026-06-26

| Property               | Class / Behavior                                                                 |
| ---------------------- | --------------------------------------------------------------------------------- |
| Tables                 | `hero_carousel`, `hero_carousel_slide`                                            |
| Ordering               | `sort_order` integer field on slides                                               |
| Visibility             | `is_active` on carousel, `is_visible` on slide                                     |
| Status values          | `published`, `draft`, `scheduled`                                                  |
| Read shape             | `getHeroCarouselManager()` returns active carousel + normalized slides             |
| Write shape            | create, update, delete, reorder actions are isolated in `actions/hero-carousel.ts` |

**Pattern notes:**
- Data access stays server-side and uses the existing Drizzle instance.
- The read query is normalized so the admin page and any future editor surfaces can consume the same shape.
- Schema is separated from UI so the same model can support future scheduling or multi-carousel work.

## Admin Hero Slide Scheduling

File: `components/admin/hero-section/hero-slide-editor.tsx`
Last updated: 2026-06-26

| Property               | Class / Behavior                                                                 |
| ---------------------- | --------------------------------------------------------------------------------- |
| Status control         | `Select` with `published`, `draft`, `scheduled`                                   |
| Schedule control       | `Input type="datetime-local"` bound to `publishAt`                                |
| Persistence            | Status and publish time flow through `actions/hero-carousel.ts`                   |
| Public visibility      | Scheduled slides are shown once `publishAt` is reached                            |

**Pattern notes:**
- `publishAt` is optional for drafts and published slides.
- Duplicate/new-slide flows clear `publishAt` unless the user sets it explicitly.
- The admin editor keeps status and schedule together instead of splitting them into separate dialogs.

 ---

## Tiptap Rich Text Editor

File: `components/ui/rich-text-editor.tsx`
Last updated: 2026-07-04

 | Property               | Class / Behavior                                                      |
 | ---------------------- | --------------------------------------------------------------------- |
 | Container              | `rounded-lg border border-input bg-transparent`                     |
 | Focus state            | `focus-within:border-ring focus-within:ring-4 focus-within:ring-ring/20` |
 | Invalid state          | `aria-invalid:border-destructive aria-invalid:ring-destructive/20`  |
 | Disabled state         | `disabled:cursor-not-allowed disabled:opacity-50`                     |
 | Toolbar background     | `border-b border-border px-1.5 py-1.5`                                |
 | Toolbar buttons        | `Button variant="ghost" size="icon"` — `size-7 shrink-0 p-0`         |
 | Active button state    | `bg-muted text-foreground` (same hover state for active)              |
 | Button icon size       | `size-3.5`                                                            |
 | Separator              | `h-4 w-px bg-border`                                                  |
 | Editor text size       | `text-base md:text-sm`                                                |
 | Editor min height      | `min-h-32`                                                            |
 | Content prose colors   | All use theme tokens (never hardcoded hex)                            |
 | Heading 2              | `text-lg font-semibold text-foreground`                               |
 | Heading 3              | `text-base font-semibold text-foreground`                             |
 | Paragraphs             | `leading-relaxed text-foreground`                                     |
 | Lists                  | `list-disc/list-decimal pl-5 text-foreground`                         |
 | Blockquote             | `border-l-2 border-border italic text-muted-foreground`             |
 | Links                  | `text-primary underline underline-offset-2 hover:text-primary/80`   |
 | Code inline            | `rounded bg-muted px-1 py-0.5 font-mono text-xs text-foreground`    |
 | Code blocks            | `rounded-md bg-muted p-3 text-xs`                                     |
 | Horizontal rules       | `border-border`                                                       |

 **Pattern notes:**
 - Uses Tiptap `StarterKit` + `Link` extension as controlled component (`value`/`onChange`).
 - `useEditor` hook configured with `immediatelyRender: false` for SSR safety; `autofocus: false`.
 - All prose styling uses Tailwind arbitrary variants (`[&_h2]:`, `[&_p]:`, etc.) scoped inside the component — no `@tailwindcss/typography` plugin required.
 - `onUpdate` normalizes `"<p></p>"` to `""` and strips trailing whitespace; parent receives `html || null` for nullable DB columns.
 - Link insertion via `window.prompt()` for URL entry — no custom popover UI (kept minimal).
 - Toolbar conditionally hidden when `editable={false}` via `isEditable` check.
 - Placeholder supports `data-placeholder` attribute but visual placeholder styling is `text-muted-foreground/60`.
 - The `rich-text-content` class on `EditorContent` is targeted by selectors for styling.
 - Used at **product level** (admin: 3 fields in product-editor-panel; storefront: 3 display-only accordions in product-detail-client), not at variant level anymore.
 - `setContent` call uses single argument (`html`) — the second argument has been removed due to Tiptap v2 type signature, where `false, { preserveWhitespace: false }` no longer matches the expected type.

## Product Placeholder SVGs

Files: `public/placeholder/*.svg`
Last updated: 2026-07-05

| Property         | Class / Behavior                                                         |
| ---------------- | ------------------------------------------------------------------------ |
| Color coding     | Each category has a distinct gradient — Dogs: orange/blue, Cats: purple/teal/green |
| Background       | `linearGradient` with two stops at 100% saturation                       |
| Icon style       | White outlined silhouettes with `stroke-width="5-6"`, `stroke-linecap="round"` |
| Icon fill        | Semi-transparent white (`rgba(255,255,255,0.2)`) for main shapes         |
| Canvas           | `viewBox="0 0 400 400"`, `rx="12"` rounded rect container                |
| File naming      | `{animal}-{category}.svg` — e.g. `dog-food.svg`, `cat-toy.svg`           |
| Default fallback | `default.svg` — grey gradient with generic box silhouette                 |
| Visual hierarchy | Product silhouette centered in the 400x400 canvas, distinct per category  |

 **Pattern notes:**
 - SVGs serve as visual product placeholders when no real product photography is available
 - Gradients use Tailwind's core color palette at full saturation for maximum visual distinction
 - Product cards display these via `<img>` tags pointing to `/placeholder/{name}.svg`
 - When an SVG fails to load, the existing `bg-muted` + `ImageIcon` fallback pattern activates
 - Each product in the seed script references its placeholder via `product.images[0].url`
 - No emoji or hardcoded text — only SVG vector graphics

 ## Server Actions

Dir: `actions/`
Last updated: 2026-06-26

Files:
- `actions/sign-in.ts` — Generic login server action using Better Auth's `auth.api.signInEmail()`

**Pattern notes:**
- All server actions live in `actions/` at project root.
- Each file exports one named async function with the `"use server"` directive.
- Functions accept a typed params object and return `{ success, message, role }`.
- Role is extracted from `response.user` with a type assertion `(response.user as { role?: string }).role`.
- The action is role-agnostic — it authenticates and returns the role, leaving redirect logic to the client.

---

## Database Seeds

Dir: `db/seed/`
Last updated: 2026-06-25

Files:
- `db/seed/admin-seed.ts` — Seed script that creates an admin user with hashed password

**Pattern notes:**
- Seed scripts use `import "dotenv/config"` for env loading (not Next.js `process.env`).
- Data is inserted via Drizzle directly (not through Better Auth API) to avoid `nextCookies` plugin dependency outside Next.js.
- Password hashing uses `@better-auth/utils/password`'s `hashPassword()` (scrypt-based, matches Better Auth's own hasher).
- Insert pattern: one `user` record + one `account` record with `providerId: "email"` and the hashed password.
- User id and account id use `crypto.randomUUID()` for UUID generation.
- Script is run via `npx tsx <path>` or the `seed:admin` npm script.
- Idempotent — checks for existing email before inserting.

---

## Proxy (Route Protection)

File: `proxy.ts`
Last updated: 2026-07-07

| Property         | Value                                          |
| ---------------- | ---------------------------------------------- |
| Matcher          | `/admin/:path*`, `/user/:path*`, `/login`, `/signup`, `/verify-email` |
| Auth check       | `auth.api.getSession()` with request headers   |
| Role check       | `session.user.role` via type assertion          |
| Unauthenticated  | Redirect to `/login?redirectTo={path}` (preserves intended destination) |
| Authenticated on auth page | Check `redirectTo` param, then Referer, then role-based dashboard |
| Wrong role       | Admin on `/user/*` → redirect to `/admin/dashboard` |
| Wrong role       | User on `/admin/*` → redirect to `/user/dashboard` |
| Unknown role     | Redirect to `/login` (prevents infinite loop)   |

**Pattern notes:**
- Named export `proxy(request: NextRequest)` is the Next.js 16 convention (replaces deprecated `middleware`).
- The `config.matcher` array defines which routes trigger the proxy.
- Session retrieval uses `await headers()` to pass the correct request context to Better Auth.
- `redirectTo` param validated as safe relative path (starts with `/`, not `//`) before redirect.
- Role is extracted with a type assertion `(session.user as { role?: string }).role` since Better Auth types don't reflect our custom `role` column.
- All other routes pass through with `NextResponse.next()`.

---

## Home Page Category Section — v2 (Image Background Cards)

File: `components/root/category-section.tsx`
Last updated: 2026-06-28

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Section background     | `bg-secondary`                                                      |
| Container              | `mx-auto max-w-7xl px-4`                                            |
| Section padding        | `py-16 md:py-20`                                                    |
| Grid                   | `grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4`          |
| Card min height        | `min-h-40 md:min-h-48`                                              |
| Card border radius     | `rounded-xl`                                                         |
| Card overflow          | `overflow-hidden`                                                    |
| Card hover             | `hover:-translate-y-1 hover:shadow-md`                              |
| Image (set)            | `bg-cover bg-center` on an `absolute inset-0` div, with `group-hover:scale-105` |
| Image (fallback)       | `bg-gradient-to-br` with color pairs cycling via index               |
| Overlay                | `absolute inset-0 bg-gradient-to-t from-black/60 to-transparent`    |
| Text container         | `relative z-10 flex w-full flex-col gap-1 p-4 md:p-5`               |
| Text — name            | `text-sm font-semibold text-white md:text-base`                     |
| Text — description     | `text-xs text-white/70 leading-relaxed line-clamp-2`                |
| Fallback gradients     | 6 pairs: blue, emerald, orange, rose, violet, teal (all with `/80` opacity) |

**Pattern notes:**
- Section is a full-width `bg-secondary` band between the hero and any subsequent content.
- Cards use background images instead of icons — when a category has an `image` URL, it renders as a CSS background; otherwise a gradient fallback cycles through 6 color pairs.
- A `from-black/60 to-transparent` gradient overlay ensures white text is readable on any image.
- Text is bottom-aligned via `items-end` on the flex card container.
- Image zooms (`scale-105`) on hover while the card lifts (`-translate-y-1`) — layered motion effect.
- Icons and icon mapping (`slugIconMap`) removed entirely — no more `lucide-react` icon imports.
- Data comes from `category` table via `db/query/category.ts` — `RootCategory` includes `image: string | null`.
- Always returns `null` when no categories exist (empty state handling).
- All colors use theme tokens — no hardcoded hex values (gradient stops use Tailwind color tokens).
- The home page uses `getHomePageCategories()` which filters to active root categories with `showOnHome = true` — admins control visibility via the "Show on home page" toggle in the category editor panel.

## Home Page Brand Section

File: `components/root/brand-section.tsx`
Last updated: 2026-06-28

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Section background     | `none` (inherits `bg-background` from layout)                        |
| Container              | `mx-auto max-w-7xl px-4`                                            |
| Section padding        | `py-16 md:py-20`                                                    |
| Heading                | `text-2xl font-semibold tracking-tight md:text-3xl` — centered       |
| Subtitle               | `text-sm text-muted-foreground` — centered, `mt-2`                  |
| Heading spacing        | `mb-10` below heading block                                          |
| Grid                   | `grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4`    |
| Card background        | `bg-card`                                                           |
| Card border            | `border border-border`                                               |
| Card border radius     | `rounded-xl`                                                         |
| Card padding           | `p-2` (small spacer, logo dominates)                                |
| Card hover             | `hover:-translate-y-1 hover:shadow-md`                              |
| Logo container         | `size-20 md:size-24 rounded-lg overflow-hidden`                      |
| Logo image             | `bg-contain bg-center bg-no-repeat`, `group-hover:scale-105`         |
| Logo fallback          | `bg-linear-to-br` with color pairs at `/10`/`/5`, `Building2Icon`   |
| Logo fallback icon     | `size-10 text-muted-foreground/40`                                   |
| Brand name text        | `text-sm font-medium text-foreground` — centered                    |
| Gap between items      | `gap-3` (between logo and name)                                     |
| Fallback gradients     | 6 pairs: blue, emerald, orange, rose, violet, teal (all at `/10`/`/5` opacity) |

**Pattern notes:**
- Section has no background color (inherits page background), unlike `CategorySection` which uses `bg-secondary` — visually separates the two sections as alternating bands.
- Cards are logo-walls: the logo image dominates, brand name sits below it.
- Logos use `bg-contain` (fit within bounds) vs categories use `bg-cover` (fill container) — logos shouldn't be cropped.
- Fallback gradients are at `/10` and `/5` (very subtle) to keep an empty logo placeholder light.
- Data comes from `getHomePageBrands()` which filters to `isActive + showOnHome = true`.
- Always returns `null` when no brands with `showOnHome` exist.

## Public Category Listing Page

Files: `app/(root)/categories/[slug]/page.tsx`, `components/root/product-listing.tsx`
Last updated: 2026-06-29

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Page layout            | `mx-auto max-w-7xl px-4 py-8`                                       |
| Page header            | `text-3xl font-bold tracking-tight` (category title)                 |
| Breadcrumb             | `text-sm text-muted-foreground` with `/` separators                  |
| Description            | `text-sm text-muted-foreground leading-relaxed`                      |
| Grid                   | `lg:grid-cols-[260px_minmax(0,1fr)] gap-8` (sidebar + content)      |
| Mobile filter          | `lg:hidden` sheet trigger button with `SlidersHorizontalIcon`        |
| Filter sidebar         | `hidden lg:block` with `sticky top-32` — brand checkboxes, price range inputs, tag checkboxes, clear all |
| Sort dropdown          | `Select` with price asc/desc, newest, name asc/desc                  |
| Product grid           | `grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6`                    |
| Pagination             | Centered with disabled prev/next states, page numbers                |
| Empty state            | `text-muted-foreground` — "No products found" with clear filters link |

**Pattern notes:**
- Filter/sort changes trigger full page navigation (`router.push` with search params) — SSR renders filtered results.
- Tag filters use the DB `tags` column with `&&` array overlap operator via `getFilteredProducts()`.
- Price range inputs are `type="number"` with `min="0"` and `step="0.01"`.
- Mobile filter sheet wraps all desktop sidebar content in a `SheetContent`.
- Clear all button resets all search params to empty.

## Product Card

File: `components/root/product-card.tsx`
Last updated: 2026-07-04

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Card container         | `group flex flex-col rounded-xl border border-border bg-card overflow-hidden` |
| Card hover             | `hover:-translate-y-1 hover:shadow-md`                              |
| Image container        | `aspect-square relative overflow-hidden bg-muted`                    |
| Image hover            | `group-hover:scale-105 transition-transform duration-300`            |
| Sale badge             | `Badge className="absolute left-2 top-2 rounded-full bg-primary text-primary-foreground text-xs"` |
| Wishlist heart         | `<WishlistToggleButton productId={product.id} />` — `absolute right-2 top-2` (opposite side of sale badge) |
| Content area           | `flex flex-col gap-1.5 p-3`                                         |
| Brand name             | `text-[10px] font-semibold uppercase tracking-widest text-muted-foreground` |
| Product name           | `text-sm font-medium text-foreground line-clamp-2`                   |
| Tags                   | `flex flex-wrap gap-1` with `Badge variant="secondary" className="rounded-full text-[9px] px-1.5 py-0"` |
| Sale price             | `text-sm font-bold text-foreground`                                  |
| Original price         | `text-xs text-muted-foreground line-through ml-1`                    |

**Pattern notes:**
- Links wrap the entire card (`Link href={`/products/${slug}`} className="flex flex-col flex-1"`).
- Brand badge uses `text-[10px]` uppercase tracking-widest — same pattern as category sections.
- Image uses `<img>` tag (not `next/image`) pending resolution of image optimization strategy.
- Sale badge uses `position:absolute` overlaid on the image container.
- Wishlist heart overlay uses `position:absolute right-2 top-2` overlaid on the image with `pointer-events: auto`; nested inside `<a>` tag with `e.preventDefault()` + `e.stopPropagation()` to prevent navigation.

## Wishlist Toggle Button

File: `components/root/wishlist-toggle-button.tsx`
Last updated: 2026-07-04

### Overlay variant
| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Container              | `flex size-9 items-center justify-center rounded-full bg-background/80 shadow-sm backdrop-blur-sm` |
| Icon                   | `HeartIcon size-4` — `fill-red-500 text-red-500` when in wishlist, `text-muted-foreground hover:text-red-400` when not |
| Placement              | `absolute right-2 top-2` on ProductCard image container              |

### Inline variant
| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Container              | `Button variant="outline" size="icon" className="size-10 rounded-full"` |
| Icon                   | `HeartIcon size-5` — same fill logic as overlay                     |

**Pattern notes:**
- Uses `useWishlist()` from `WishlistProvider` context.
- `e.preventDefault()` + `e.stopPropagation()` on overlay click prevents the parent `Link` from navigating.
- Always a client component (`"use client"`).

## Wishlist Provider

File: `components/root/wishlist-context.tsx`
Last updated: 2026-07-04

| Property               | Behavior                                                             |
| ---------------------- | -------------------------------------------------------------------- |
| Guest mode             | Reads/writes `localStorage("wishlist")` — stores `string[]` of product IDs |
| Logged-in mode         | Reads/writes DB via `actions/wishlist.ts` — `getMyWishlistProductIds`, `toggleWishlistItem`, etc. |
| Login merge            | On first login detection, calls `syncGuestWishlistWithDb()` then clears localStorage |
| Events                 | Listens for `window "wishlist-updated"` custom event (for direct localStorage writes) |
| Exposed values         | `wishlistProductIds: string[]`, `isLoading: boolean`, `isInWishlist(id): boolean` |
| Exposed actions        | `toggleWishlist(productId): Promise<void>` — optimistic toggle with rollback |
| Invalidation           | Server actions call `revalidateTag("wishlist-<userId>", "max")`      |

**Pattern notes:**
- Mirrors `CartProvider` pattern exactly: guest→DB sync, same import structure, same event name conventions.
- `toggleWishlist` updates local state optimistically (toggle in array) before calling the server action; reverts on error.
- No `pg` import chain — uses server actions instead of direct DB queries for client-side operations.
- Wrapped in `app/(root)/layout.tsx` inside `<CartProvider>`.

## Wishlist Badge Button

File: `components/root/wishlist-badge-button.tsx`
Last updated: 2026-07-04

| Property | Class / Behavior |
|---|---|
| Purpose | Shows heart icon with wishlist count badge in header |
| Position | Rendered inside `header.tsx` action links area, replacing generic Wishlist link |
| Icon | `HeartIcon size-4 md:size-5` — `text-primary-foreground/70`, hover `text-primary-foreground` |
| Badge | Absolute positioned `.size-4.5` badge with `bg-background text-primary` — appears only when count > 0 |
| Tooltip | "Wishlist" — matches other icon buttons in header |
| Data source | `useWishlist()` — `wishlistProductIds.length` |
| SSR-safe | Uses `useSyncExternalStore` for hydration guard (same pattern as `CartDrawerTrigger`) |

## Wishlist Page

File: `app/user/wishlist/page.tsx`
Last updated: 2026-07-04

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Layout                 | `flex flex-1 flex-col gap-6 p-4 pt-0` (matches user dashboard)       |
| Heading                | `text-2xl font-bold tracking-tight` "My Wishlist" + count badge      |
| Count badge            | `rounded-full bg-muted px-3 py-1 text-sm` — "{N} items"              |
| Grid                   | `grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4` of `ProductCard`s |
| Empty state            | Centered card with `HeartIcon` placeholder, "Your wishlist is empty" heading, "Browse products" `Button` link to `/shop` |

**Pattern notes:**
- Server component — data fetched via `getWishlistProducts(userId)` with `cacheTag("wishlist-<userId>")`.
- Already guarded by `/user/layout.tsx` auth redirect (redundant `redirect` in page as safety net).
- Uses `ProductCard` which includes `WishlistToggleButton` overlay.

## Product Detail Page

File: `app/(root)/products/[slug]/page.tsx`
Last updated: 2026-06-29

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Page layout            | `mx-auto max-w-7xl px-4 py-8`                                       |
| Grid                   | `md:grid-cols-2 gap-8 lg:gap-12`                                    |
| Image container        | `aspect-square overflow-hidden rounded-xl bg-muted`                  |
| Sale badge             | `Badge className="absolute left-3 top-3 rounded-full bg-primary text-primary-foreground"` |
| Thumbnails             | `size-16 shrink-0 rounded-lg border-2` with `border-primary` for active |
| Brand name             | `text-xs font-semibold uppercase tracking-widest text-muted-foreground` |
| Title                  | `text-2xl font-bold md:text-3xl text-foreground`                    |
| Tags                   | `Badge variant="secondary" className="rounded-full"`                 |
| Sale price             | `text-2xl font-bold text-foreground`                                 |
| Original price         | `text-lg text-muted-foreground line-through`                         |
| Short description      | `text-sm leading-relaxed text-muted-foreground`                      |
| Full description       | `border-t border-border pt-5` with `whitespace-pre-line`             |

## Product Detail Client (Variant Selector + Cart + Accordions)

File: `components/root/product-detail-client.tsx`
Last updated: 2026-07-17

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Variant buttons        | `rounded-lg border px-4 py-2 text-sm` with `border-primary bg-primary/10 font-medium text-primary` for selected |
| Quantity stepper       | `rounded-lg border border-border` with `size-10` buttons and `MinusIcon`/`PlusIcon` |
| Buy Now button         | `Button size="lg" rounded-full flex-1` primary (filled) — shows `Buy Now · ₹{total}` |
| Add to cart button     | `Button variant="outline" size="lg" rounded-full flex-1` outline — `ShoppingBagIcon` + "Add to cart" |
| Stock warning          | `text-xs text-destructive` — "Only N left in stock" or "Out of stock" |
| Accordion container    | `space-y-2` below add-to-cart — `Accordion type="multiple"` with up to 3 items |
| Accordion item         | `border rounded-xl px-5 py-1` with `AccordionTrigger` + `AccordionContent` |
| Accordion trigger      | `text-sm font-semibold hover:no-underline`                           |
| Accordion content      | `proseClass` (shared constant with editor — `[&_h2]:...` etc.) via `dangerouslySetInnerHTML` |
| Prose constant         | Same arbitrary-variant tailwind classes as the editor — no `@tailwindcss/typography` plugin |
| Props (new)            | `description: string | null`, `features: string | null`, `moreInformation: string | null` |

**Pattern notes:**
- Three accordion items: Description, Key Features, More Information — only rendered when content exists.
- Description item is `defaultValue={["description"]}` (open by default when non-empty).
- `type="multiple"` allows all three to be open simultaneously.
- Prose styling uses the `proseClass` constant defined in this file — must match the editor's styling for consistent rendering.
- Variant selection sets state locally; add-to-cart writes to DB via `useCart().addItem` (server action) — no localStorage.
- Buy Now navigates to `/checkout?mode=buy-now&productId=...&variantId=...&quantity=...` — never touches the cart; server revalidates price/stock on checkout page.
- Quantity cannot exceed `stockQuantity` when stock is tracked.
- Cart data is merged on login via the cart provider (`CartProvider`).

## Cart Context (Provider)

File: `components/root/cart-context.tsx`
Last updated: 2026-07-17

| Property               | Behavior                                                             |
| ---------------------- | -------------------------------------------------------------------- |
| Guest mode             | DB-backed via httpOnly cookie (`wch_guest_cart`) — server creates cart, writes cookie |
| Logged-in mode         | DB-backed via session userId — server resolves identity from session |
| Login merge            | On `user?.id` transition from null to real, calls `mergeGuestCart` server action (transactional) |
| Auth plugin fallback   | `cartMergePlugin` in `lib/auth.ts` attempts merge on sign-in response hooks |
| Identity resolution    | Server-side in `resolveIdentity()` — never trusts client userId |
| Exposed values         | `items: CartWithItem[]`, `count: number`, `subtotal: number`, `isLoading: boolean` |
| Exposed actions        | `addItem`, `updateQuantity`, `removeItem`, `clearCart`, `mergeGuestCart` |
| Pricing                | Live from `productVariant.salePrice ?? productVariant.price` — no stored price on cart_item |
| Invalidations          | Server actions call `revalidateTag("cart", "max")` and `revalidateTag("cart-<userId>", "max")` |

**Pattern notes:**
- No more localStorage — all cart state lives in the database for both guests and logged-in users.
- Guest identity uses httpOnly cookie (`wch_guest_cart`) to prevent XSS theft.
- Merge is transactional: reassigns guest cart to user if user has no existing cart, otherwise combines quantities for matching product+variant pairs.
- Optimistic updates after server action resolves (not before) — rollback on error.
- Cart drawer (`cart-drawer.tsx`) works unchanged — it reads from `useCart()` context.
- Ownership verified on every mutation via `getCartItemOwner()` joining cart + cart_item.

## Cart Drawer

File: `components/root/cart-drawer.tsx`
Last updated: 2026-07-03

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Trigger                | `SheetTrigger asChild` wrapping a `Button variant="ghost"` with `ShoppingCartIcon` + count badge |
| Content panel          | `SheetContent className="flex w-full flex-col sm:max-w-md"`          |
| Header                 | `SheetTitle` with `ShoppingBagIcon` — "Shopping Cart"                |
| Empty state            | Centered `ShoppingBagIcon` (muted) + "Your cart is empty" + "Continue Shopping" link |
| Item row               | `flex gap-3` with `size-20` thumbnail, product name, variant name, quantity stepper, line total, remove button |
| Image placeholder      | `size-20 shrink-0 overflow-hidden rounded-lg bg-muted` with `ImageIcon size-6 text-muted-foreground/30` |
| Quantity stepper       | `rounded-md border border-border` with `size-7` buttons and `MinusIcon`/`PlusIcon` |
| Remove button          | `Trash2Icon className="size-4"` with `hover:text-destructive`        |
| Subtotal               | `Separator` + `flex justify-between` with `text-lg font-bold` subtotal |
| Checkout button        | `Button className="w-full rounded-full" size="lg" asChild` → `/checkout` |
| Footer note            | `text-xs text-muted-foreground text-center` — "Shipping and taxes calculated at checkout" |

**Pattern notes:**
- Uses `Sheet` from shadcn (slides in from right) — matches mobile nav pattern.
- Cart trigger replaces the old static `Link href="/cart"` button in the header.
- Quantity updates are instant via context state (no loading states for guest mode).
- Badge count uses `useSyncExternalStore` with `getServerSnapshot: () => 0` and client subscription — no badge element rendered when count is 0 to prevent hydration mismatch.
- Image placeholder uses the same `bg-muted` + `ImageIcon` pattern as the product image gallery empty state — no emoji or hardcoded fallback text.

## Cart Drawer Trigger (Header Badge)

File: `components/root/cart-drawer.tsx`
Last updated: 2026-07-01

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Trigger variant        | `Button variant="ghost" size="icon"` with `ShoppingCartIcon`         |
| Badge visibility       | Conditionally rendered: `{displayCount > 0 && <Badge>…}` — no element when empty |
| Badge styling          | `Badge className="absolute -top-1.5 -right-1.5 rounded-full text-[10px] px-1 min-w-4 h-4 flex items-center justify-center"` |
| Hydration strategy     | `useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot)` with server snapshot = `0` |

**Pattern notes:**
- The badge is NOT rendered when count is 0 — this prevents the string "0" from appearing during SSR/hydration (which would flash and then disappear on client).
- `getServerSnapshot` returns 0 (matches SSR no-badge state) so first client render matches server.
- This approach avoids the `hidden` CSS class approach — if the badge text "0" is rendered on server, `hidden` class is not applied until client JS runs, causing visible flash.

## Product Image Gallery

File: `components/root/product-image-gallery.tsx`
Last updated: 2026-07-01

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Container              | `aspect-square overflow-hidden rounded-xl bg-muted relative`         |
| Main image             | `fill object-cover` inside shadcn `Carousel` with single slide       |
| Thumbnails             | `flex gap-2 mt-3 overflow-x-auto pb-2`                               |
| Thumbnail item         | `size-16 shrink-0 rounded-lg border-2 overflow-hidden cursor-pointer` |
| Thumbnail active       | `border-primary`                                                     |
| Thumbnail hover        | `opacity-80`                                                         |
| Lens effect            | Imported Magic UI `Lens` — wraps each `<img>` for hover magnification |
| Empty state            | `bg-muted` with `ImageIcon` in `text-muted-foreground`               |

**Pattern notes:**
- Uses shadcn `Carousel` with Embla under the hood.
- Thumbnails are clickable — clicking scrolls the carousel to the corresponding slide.
- Images include `variantId` field (optional) — gallery passes it through; filtering is handled by parent.
- `Lens` component wraps each `<img>` inside the carousel for magnifying glass effect on hover.

## Product Page Client (Variant-Image Linking)

File: `components/root/product-page-client.tsx`
Last updated: 2026-07-04

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Layout                 | `md:grid-cols-2 gap-8 lg:gap-12` (image gallery + detail panel)      |
| State                  | `selectedVariantId: string | null` — tracks current variant selection |
| Image filtering        | When variant selected: show images with matching `variantId` + general images (null variantId). When no variant or variant has no linked images: show all general images |
| Fallback logic         | If the selected variant has 0 linked images, falls back to all general images |
| Props                  | Receives `product: FullProductDetail` with images containing `variantId`, plus `description`, `features`, `moreInformation` strings |

**Pattern notes:**
- This is the wrapper component that replaces the old direct rendering of `ProductImageGallery` + `ProductDetailClient` in the page.
- Owns `selectedVariantId` state and passes it down to both gallery and detail panel.
- `ProductDetailClient` gets an `onVariantChange` callback to notify parent of selection changes.
- Image filtering keeps the data flow unidirectional: variant change → filter images → render gallery.

## Related Products

File: `components/root/related-products.tsx`
Last updated: 2026-07-04

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Container              | `mt-16` with `text-2xl font-bold tracking-tight` heading "You may also like" |
| Grid                   | `mt-6 grid grid-cols-2 md:grid-cols-4 gap-4 lg:gap-6`              |
| Product card           | Uses existing `ProductCard` component — styling is inherited         |
| Empty state            | Returns `null` (nothing rendered when no related products found)     |
| Props                  | `products: ProductRow[]`                                             |

**Pattern notes:**
- Server component — no client interactivity.
- Products are passed in pre-fetched from the parent (product detail page server component).
- Query uses `getRelatedProducts` from `db/query/products.ts` — matches by category first, then brand, then newest products.
- Always excludes the current product (`ne(product.id, productId)`).

## Product Reviews

File: `components/root/product-reviews.tsx`
Last updated: 2026-07-04

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Container              | `scroll-mt-20` with `text-xl font-semibold tracking-tight text-foreground` heading "Customer Reviews" |
| Average rating badge   | `rounded-full bg-muted px-3 py-1 text-sm` — `<StarRating>` + `text-muted-foreground` count |
| Star icons             | `size-3.5` `StarIcon` — filled (`fill-primary text-primary`) vs unfilled (`fill-muted-foreground/20 text-muted-foreground/20`) |
| Review card            | `rounded-lg border border-border bg-card p-4`                        |
| Avatar                 | `size-8 rounded-full bg-primary/10 text-sm font-semibold text-primary` (initials) |
| Review title           | `text-sm font-semibold text-foreground`                              |
| Review body            | `text-sm leading-relaxed text-muted-foreground`                     |
| Review date            | `text-xs text-muted-foreground` — relative format (Today, Yesterday, N days ago, months ago) |
| Review photos          | `flex flex-wrap gap-2 mt-3` — `relative size-20 overflow-hidden rounded-lg border border-border` with `<Image fill>` |
| Form condition         | Only renders when `canReview \|\| userReview` (purchased or editing existing) |
| Props                  | `summary`, `reviews` (with images), `userReview` (with images), `canReview`, `onRefresh`, `onCreated` |
| Empty state            | `py-8 text-center text-sm text-muted-foreground` — "No reviews yet. Be the first to share your thoughts!" |

**Pattern notes:**
- Server component — reads real data from DB via props, no direct DB calls.
- Review photos display in a horizontal row below the review body when present.
- Form rendering is gated by `canReview || userReview` — users who haven't completed an order for this product don't see the form.
- Positioned below the accordion section and related products on the product detail page.

## Product Reviews Section (Client Wrapper)

File: `components/root/product-reviews-section.tsx`
Last updated: 2026-07-26

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Component type         | `"use client"` — wraps `<ProductReviews>` for state management       |
| State                  | `pendingReviews`, `pendingUserReview` — tracks locally added reviews |
| Dedup strategy         | `id`-based `reviewKey(r) = r.id` via `useMemo` — filters duplicates  |
| `handleCreated`        | Adds review to `pendingReviews` (optimistic, no server re-fetch)     |
| `handleRefresh`        | No-op (intentionally empty — no `router.refresh()` to avoid Suspense unmount) |
| Server action cache    | Uses `updateTag(tag)` (immediate expiry) not `revalidateTag(tag, "max")` |

**Pattern notes:**
- `router.refresh()` intentionally removed from `handleRefresh` — calling it would unmount the Suspense boundary, losing the pending state added by `handleCreated`.
- Dedup is `id`-based, not content-based — `createReview` returns the real `reviewId` from the DB (not `crypto.randomUUID()`), so the optimistic entry matches the server entry exactly on next page load.
- `updateTag(tag)` provides immediate cache expiry (no stale-while-revalidate window that could show stale data).

## Review Form

File: `components/root/review-form.tsx`
Last updated: 2026-07-26

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Form container         | `flex flex-col gap-4 rounded-xl border border-border bg-card p-4`  |
| Form library           | `useForm<ReviewFormValues>` + `zodResolver(reviewFormSchema)`        |
| Form components        | shadcn `<Form>` / `<FormField>` / `<FormItem>` / `<FormLabel>` / `<FormControl>` / `<FormMessage>` |
| Star picker            | Inline via `useWatch("rating")` — renders `StarIcon` buttons (`size-6`), selected= `fill-primary text-primary`, unselected= `fill-muted-foreground/20 text-muted-foreground/20 hover:fill-primary/50 hover:text-primary/50`, `onClick` calls `field.onChange(n)` |
| Title field            | `<Input placeholder="Title of your review">`                        |
| Body field             | `<Textarea placeholder="Write your review..." rows={4}>`            |
| Image upload           | `<ReviewImageUpload>` component with `imageUrls` bound via `form.setValue` |
| Submit button          | Shows `Spinner` during submit, disabled `isPending`                 |
| Edit mode              | Pre-populates form fields from `existingReview` prop                |
| Delete button          | `Button variant="destructive" size="sm"` with `Trash2Icon size-4` inside `<ConfirmDialog>` wrapper |
| Delete callback        | `onDeleted` prop — calls `onDeleted ?? onSaved` after successful deletion |
| Success state          | After create: "Review Submitted" with `CheckCircle2Icon` heading     |

**Pattern notes:**
- Uses `useWatch` instead of `form.watch` for RN — React Compiler flags `form.watch` as incompatible.
- Star picker is rendered as a `<div className="flex gap-0.5">` of `<button type="button">` elements — not shadcn `<FormControl>` — since it's a custom widget.
- `imageUrls` validation accepts relative paths (`/upload/...`) not just absolute URLs.

## Review Image Upload

File: `components/shared/review-image-upload.tsx`
Last updated: 2026-07-26

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Component type         | `"use client"` — multi-image upload widget                           |
| Max images             | 5                                                                    |
| Upload trigger         | `Button variant="outline" size="sm"` with `PlusIcon` — only shown when `imageUrls.length < 5` |
| Image preview          | `flex flex-wrap gap-2 mt-2` — each `relative size-20 rounded-lg overflow-hidden border` |
| Remove button          | `absolute top-0.5 right-0.5 flex size-5 items-center justify-center rounded-full bg-foreground/80 text-background opacity-0 transition-opacity group-hover:opacity-100` with `XIcon size-3` |
| Upload behavior        | Instant upload on file select (via `uploadImageAction`, subfolder `reviews`) |
| Delete behavior        | Removes from local state + calls `deleteUploadedFile(url)` for disk cleanup |
| Props                  | `imageUrls: string[]`, `onChange: (urls: string[]) => void`          |

**Pattern notes:**
- Reuses `lib/upload.ts` + `actions/upload.ts` for server-side file handling.
- Files stored in `public/upload/reviews/` subfolder.
- Removed files are deleted from disk immediately (not queued).
- `onChange` is the integration point with `react-hook-form` (via `form.setValue("imageUrls", urls)`).

## Order Confirmation Reviews

File: `components/root/order-confirmation-reviews.tsx`
Last updated: 2026-07-28

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Component type         | `"use client"` — per-product review cards on order confirmation page |
| Props                  | `items: OrderItem[]`, `existingReviews: Record<string, ReviewEntry \| null>` |
| State                  | `reviews` local state (initialized from `existingReviews`, updated instantly on mutations) |
| Item row               | Each item renders either a review card (if review exists) or a "Write a Review" `Button` |
| Review card            | Smaller than product page: inline star icons, title, body, images (up to 2), relative date |
| Dialog                 | Opens with `ReviewForm` in create or edit mode — keyed by `dialogKeys` counter to force remount |
| Success state          | After submission, dialog shows "Review Submitted" with `CheckCircle2Icon` |
| Delete callback        | Removes review from local `reviews` state immediately via `onDeleted` prop |
| Cross-page sync        | Uses `updateTag(tag)` (not `router.refresh()`) for data consistency |

**Pattern notes:**
- `dialogKeys` counter (`useState(0)`) incremented on each dialog open — forces `ReviewForm` to remount fresh, resetting form state cleanly.
- Only renders when `order.status === "completed"` and user is logged in (server-side gate in the page component).
- Local state provides instant reactivity — no loading spinners between action and display.

## Wishlist Page (Pagination + Multi-Variant)

File: `app/(root)/user/wishlist/page.tsx`
Last updated: 2026-07-26

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Page layout            | `flex flex-1 flex-col gap-6 p-4 pt-0` (matches user sidebar pages)   |
| Heading                | `text-2xl font-bold tracking-tight` "My Wishlist" + count badge      |
| Count badge            | `rounded-full bg-muted px-3 py-1 text-sm` — "{N} items" (sum of all variant array lengths) |
| Paginated grid         | `grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4` — 5 items/page |
| Pagination             | `<Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />` — server-side |
| Empty state            | Centered card with `HeartIcon` placeholder, "Your wishlist is empty" heading, "Browse products" link |
| Auto-navigate          | When last item on page is removed, navigates to previous page         |
| Variant-aware          | `WishlistItemCard` shows saved variant price/name; "Add to Cart" uses `useCart().addItem` |
| Header sync            | "Add to Cart" via `useCart().addItem` (not direct server action) — cart context re-fetches, badge updates |

**Pattern notes:**
- Server component accepts `searchParams`, parses `?page=N`.
- Multi-variant context: `isInWishlist(productId, variantId?)` does exact match when variantId provided.
- Removal is variant-specific (`onRemoved(productId, variantId)`).
- Saved variant details displayed via `savedVariant` from `LEFT JOIN productVariant`.

## User Reviews Page

File: `app/(root)/user/reviews/page.tsx`
Last updated: 2026-07-26

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Page layout            | `flex flex-1 flex-col gap-6 p-4 pt-0` (matches user sidebar pages)   |
| Heading                | `text-2xl font-bold tracking-tight` "My Reviews"                     |
| Review card            | `rounded-xl border border-border p-4` with product image (size-16), rating, title, body, date |
| Product image          | `size-16 shrink-0 rounded-lg overflow-hidden bg-muted` with `<img>` or `ImageIcon` fallback |
| Product link           | `text-sm font-medium hover:underline` → `/products/{slug}#customer-reviews` |
| Review photos          | `flex gap-2 mt-3` — same as product page review card                 |
| Edit action            | `Button variant="outline" size="sm"` `PencilIcon` — links to product page anchor |
| Delete action          | `Button variant="ghost" size="icon"` `Trash2Icon text-destructive` with `ConfirmDialog` |
| Empty state            | `StarIcon` placeholder + "No reviews yet." + "Browse products" link   |

## User Orders Page (Pagination)

File: `components/user/order-page-client.tsx`, `app/(root)/user/orders/page.tsx`
Last updated: 2026-07-26

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Page layout            | `flex flex-1 flex-col gap-6 p-4 pt-0` (matches user sidebar pages)   |
| Heading                | `text-2xl font-bold tracking-tight` "My Orders"                      |
| Order card             | `rounded-xl border border-border bg-card p-4` — order number, date, status badge, item count, total |
| Status badge           | `Badge variant={STATUS_VARIANT[status]}` — same variant map as admin |
| Pagination             | `<Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />` — server-side, 5/page |
| Empty state            | `ShoppingBagIcon` placeholder + "No orders yet." + "Start Shopping" link |
| Suspense wrapper       | Page wraps in `<Suspense>` with `OrdersFallback` (pulse skeleton)    |

## Admin Product Workspace

File: `components/admin/products/product-workspace.tsx`
Last updated: 2026-07-11

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Page layout            | `flex flex-col gap-6` (matches admin workspace pattern)              |
| Split grid             | `xl:grid-cols-[380px_minmax(0,1fr)] gap-6`                          |
| Left panel             | `div.flex.flex-col.gap-4` wrapping filter Card + ProductList + `<Pagination>` |
| Filter card            | `Card` above the list: name search + 4 selects + price range + clear button |
| Filter — name input    | `Input` with `SearchIcon`, debounced 300ms, controlled from server prop |
| Filter — selects       | `Select` for category/brand/status/stock — status "all" sentinel value, controlled |
| Filter — price range   | Two `Input type="number"` (min/max), apply on blur + Enter key       |
| Filter — clear button  | `Button variant="ghost" size="sm"` — "Clear all" with `XIcon`, removes all filter params |
| List row               | `rounded-lg border px-3 py-2.5` with `hover:bg-muted/30`            |
| Product row selected   | `border-primary/50 bg-muted/50`                                     |
| List row text          | `text-sm font-medium` (name), `text-[11px] text-muted-foreground/60` (brand) |
| Status badges          | `Badge variant="outline"` — green for active, muted for inactive     |
| Pagination             | `<Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />` below list |
| Right panel            | `ProductEditorPanel` when selected, empty state card otherwise       |
| Create dialog          | `DialogContent` with name, slug, brand select, category checkboxes   |
| State management       | `useState` for selectedProduct + draft, `useTransition` for saving   |
| Empty state (right)    | "Select a product to edit" prompt inside a Card                      |
| Page navigation        | `router.push` via `buildQuery` — URL-driven, preserves all filter params |
| Search input sync      | No useEffect — local state diverges only during debounce window; URL is source of truth |

## Admin Filter Card

File: `components/admin/products/product-workspace.tsx` (inline filter panel)
Last updated: 2026-07-11

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Container              | `Card` with `CardContent className="flex flex-col gap-3 p-3"`       |
| Search input wrapper   | `relative` with `SearchIcon` at `absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground` |
| Search input           | `Input` with `className="pl-9"` — matches shadcn default `h-8 rounded-lg border border-input` |
| Filter grid (2-col)    | `grid grid-cols-2 gap-2` — pairs of Selects or price Inputs          |
| Select triggers        | shadcn `SelectTrigger` default styling (`h-8 rounded-lg border border-input`) |
| Select "all" sentinel  | `SelectItem value="all"` with label "All …" — mapped to empty string `""` in state/URL |
| Price inputs           | `Input type="number" min="0" step="0.01"` — no extra className, uses default Input styling |
| Clear button           | `Button variant="ghost" size="sm" className="w-full gap-1.5 text-muted-foreground"` |
| Clear button icon      | `XIcon className="size-3.5"`                                        |
| Active filter display  | Button only renders when `hasActiveFilters` is truthy                 |

**Pattern notes:**
- Filter card padding (`p-3`) is tighter than editor panels (`p-4`) but matches list card padding — both are sidebar content.
- Filter grid gap (`gap-2`) is tighter than the filter card's inter-section gap (`gap-3`) — fields within a row are closer than the rows themselves.
- The filter card sits directly above the list card in the left sidebar (`flex flex-col gap-4` wrapper). No visual separator between them — the Card border provides implicit grouping.
- Select "all" sentinel pattern: `"all"` is the Select value displayed to the user; the component maps it to `""` (empty string) for URL params and filter logic. Every Select filter should use this same pattern.
- Price inputs apply on `onBlur` and `onKeyDown("Enter")` — not on every keystroke. This prevents navigation spam while the user types.
- Clear button is full-width, ghost variant, muted text — visually lightweight to avoid competing with the filter controls above it.
- This filter card pattern should be reused for any admin list page that needs server-side filtering (e.g., future orders, users). Keep `gap-3 p-3` for the card, `gap-2` for 2-col grids, and `grid-cols-2` for field pairs.

## Admin Product Editor Panel

File: `components/admin/products/product-editor-panel.tsx`
Last updated: 2026-07-04

| Property               | Class / Behavior                                                     |
| ---------------------- | --------------------------------------------------------------------- |
| Panel container        | `Card` with `CardHeader border-b border-border` + `CardContent`      |
| Sections               | Basic Info, Categories, Product Content, Variants, Images, Tags, Settings |
| Basic info             | name, slug, currency `Select` (INR/NPR/USD/EUR/GBP)                 |
| Categories             | Multi-select checkboxes with search                                  |
| Product content        | 3 `RichTextEditor` fields: Description, Key Features, More Information |
| Variants               | Create/Edit/Delete — each variant has price, salePrice, SKU, stockQuantity, weight, sortOrder, shortDescription |
| Variant edit form      | `Card` grid layout matching add variant form (full fields)            |
| Images                 | Upload, set primary, delete, **variant selector** (`Select` per image to link to variant) |
| Variant image linking  | Each image row has `<Select>` with options: "General" + all variant names — calls `updateProductImageVariant` on change |
| Tags                   | Text input with tag chips (Enter to add, X to remove) — stored as `text[]` |
| Settings               | Active toggle, featured toggle                                        |
| Save                   | Primary button calling `updateProduct` or `createProduct`             |
| Delete                 | `Button variant="ghost"` wrapped in `ConfirmDeleteDialog`             |

**Pattern notes:**
- Product content fields (description/features/moreInformation) use `RichTextEditor` for rich HTML input and are stored on the `product` table — not per-variant.
- Variants no longer have a `description` field; variant descriptions have been removed from the schema and migrated to product level.
- Tags use PostgreSQL `text[]` with `&&` array overlap for filtering.
- Currency is product-level — all variants inherit the product's currency for display.
- All fields map to Zod validated schemas before DB write.

## Validation Layer

Files:
- `validation/index.ts` — `formatZodError`, regex exports, re-exports from sub-modules
- `validation/product.ts` — `productSchema`, `variantSchema`
- `validation/category.ts` — `categorySchema`
- `validation/brand.ts` — `brandSchema`
- `validation/hero-carousel.ts` — `heroCarouselSlideSchema`, `heroCarouselSettingsSchema`
Last updated: 2026-07-02

| Schema | File | Used In | Key Constraints |
|--------|------|---------|-----------------|
| `productSchema` | `validation/product.ts` | `actions/products.ts`, `product-workspace.tsx` | name 1-255 chars, slug regex `^[a-z0-9-]+$`, currency enum, description/features/moreInformation optional text max 50000 |
| `variantSchema` | `validation/product.ts` | `actions/products.ts`, `product-editor-panel.tsx` | price ≥ 0, salePrice nullable, stock ≥ 0, weight ≥ 0 |
| `categorySchema` | `validation/category.ts` | `actions/category.ts`, `category-editor-panel.tsx`, `category-workspace.tsx` | name 1-100 chars, slug regex, description optional |
| `brandSchema` | `validation/brand.ts` | `actions/brands.ts`, `brand-editor-panel.tsx`, `brand-workspace.tsx` | name 1-100 chars, slug regex, website optional URL |
| `heroCarouselSlideSchema` | `validation/hero-carousel.ts` | `actions/hero-carousel.ts`, `hero-slide-editor.tsx` | title optional, href optional, status enum, sortOrder ≥ 0 |
| `heroCarouselSettingsSchema` | `validation/hero-carousel.ts` | `actions/hero-carousel.ts` | autoplay boolean, intervalMs number, loop boolean, arrows boolean, dots boolean |

**Pattern notes:**
- All schemas export `formatZodError(err: ZodError): string` for human-readable error messages.
- Create operations use `schema.safeParse(input)` (full schema).
- Update operations use `schema.partial().safeParse(input)` (partial).
- All server actions return `{ success: false, message }` on validation failure (no throw).
- Client-side validation uses the same Zod schemas via `react-hook-form` + `@hookform/resolvers/zod`.

## Form (shadcn/ui)

File: `components/ui/form.tsx`
Last updated: 2026-07-02

| Component | Description |
|-----------|-------------|
| `Form` | Root provider using `FormProvider` from react-hook-form |
| `FormField` | Wraps `Controller` with `useFormField` context |
| `FormItem` | `<div>` wrapper with `space-y-2` |
| `FormLabel` | Styled `<Label>` with error state color |
| `FormControl` | Wraps child input and passes `aria-describedby` / `aria-invalid` |
| `FormDescription` | `<p>` with `text-[0.8rem] text-muted-foreground` |
| `FormMessage` | Shows `fieldState.error?.message` with `text-[0.8rem] font-medium text-destructive` |

**Pattern notes:**
- Editor panels own their `useForm` instance; initialize via `form.reset()` on prop/id change.
- Create dialogs own their `useForm` with `zodResolver(schema)`; removed draft/onChange pattern.
- `FormField` wraps every user-editable field with `name` matching the schema key.
- `FormControl` wraps the actual input (`<Input>`, `<Select>`, etc.).
- Image upload fields use custom components (`BrandLogoField`, `CategoryImageField`) that accept `value`/`onChange` props from `form.setValue()`.
- `form.watch()` triggers React Compiler warnings (incompatible library) — pre-existing, no re-memoization issues in practice.

## Admin Hot Picks Workspace

File: `components/admin/hot-picks/hot-picks-workspace.tsx`
Last updated: 2026-07-09

| Property         | Class / Behavior                                                     |
| ---------------- | ------------------------------------------------------------------- |
| Page layout      | `flex flex-col gap-6` (matches admin workspace pattern)             |
| Page header      | `flex items-start justify-between gap-4` — title block left, action right |
| Header title     | `h1 text-2xl font-semibold tracking-tight text-foreground`          |
| Header subtitle  | `text-sm text-muted-foreground` (max-w-2xl)                          |
| Header action    | `Button` with `PlusIcon data-icon="inline-start"` — "Add product", `className="shrink-0"` |
| Title row       | `flex items-center gap-3` — `Input max-w-xs` (section title) + `Button variant="outline" size="sm"` "Save title" |
| Table card       | `rounded-lg border border-border` (no Card wrapper — raw Table)      |
| Table head cell  | `TableHead` with fixed widths `w-20` (Order), `w-28` (Actions)      |
| Row reorder btn  | `Button variant="ghost" size="icon" className="size-7"` with `size-3.5` arrows, `disabled` at bounds |
| Product thumb    | `size-10 shrink-0 overflow-hidden rounded-md bg-muted` + `<img className="size-full object-cover">` |
| Product thumb empty | `text-muted-foreground/40 text-lg` 🐾 emoji fallback               |
| Product name     | `text-sm font-medium text-foreground`                               |
| Product brand    | `text-xs text-muted-foreground`                                     |
| Status badge     | `Badge variant={active ? "default" : "secondary"}` — "Active" / "Hidden" |
| Action buttons   | `Button variant="ghost" size="icon" className="size-8"` — toggle (Eye/EyeOff `size-3.5`), remove (`text-destructive hover:text-destructive`) |
| Remove wrapper   | `ConfirmDeleteDialog onConfirm={handleRemove} itemLabel="hot pick"` wraps the trash `Button` |
| Empty state      | `Card` > `CardContent flex flex-col items-center justify-center gap-3 py-16 text-center` — "No hot picks yet" + subtitle + `Button` "Add product" |
| Loading state    | `isPending` from `useTransition` disables "Save title" and dialog `disabled` prop |

**Pattern notes:**
- Mirrors the admin workspace family (`HeroSectionWorkspace`, `CategoryWorkspace`, `BrandWorkspace`, `ProductWorkspace`): `flex flex-col gap-6` page, `text-2xl font-semibold tracking-tight` title, `text-sm text-muted-foreground` subtitle.
- Header action button sits at the right end of the title row via `flex items-start justify-between` — consistent with placing primary CTAs opposite the page heading.
- Status badge reuses the `Badge` component with `default`/`secondary` variants (same approach as `hero-slide-preview.tsx` boolean badges), NOT hardcoded emerald hex.
- Delete uses `ConfirmDeleteDialog` (same reusable component as category/brand/product editors) — no instant deletes.
- Table is rendered as raw `<Table>` inside a `rounded-lg border border-border` div rather than wrapped in a `Card` — intentional, keeps the table flush to the border with no inner padding.
- Product thumbnail uses `rounded-md` (not `rounded-lg`/`rounded-xl`) at `size-10` — smaller, denser than product cards.
- Empty state "Add product" button uses the default `Button` (no variant) matching the same CTA in the header.
- Reorder buttons are ghost icon buttons at `size-7` with `size-3.5` icons; action column buttons are `size-8` with `size-3.5` icons — consistent icon sizing across the row.
- Mutations run through `useTransition` with `startTransition`; errors surface via `toast.error`, label save shows `toast.success`.

## Admin Landing Sections Workspace — Reorderable List

File: `components/admin/landing-sections/landing-sections-workspace.tsx`
Last updated: 2026-07-10

| Property               | Class / Behavior                                                     |
| ---------------------- | ------------------------------------------------------------------- |
| Page layout            | `flex flex-col gap-6` (matches admin workspace pattern)             |
| Page header            | `flex items-start justify-between gap-4` — title block left, action right |
| Header title           | `h1 text-2xl font-semibold tracking-tight text-foreground`          |
| Header subtitle        | `text-sm text-muted-foreground` (max-w-2xl)                          |
| Header action          | `Link href="/admin/landing-sections/new"` → `Button` with `PlusIcon data-icon="inline-start"` — "New section" |
| Table card             | `rounded-lg border border-border` (raw Table, no Card wrapper)       |
| Section title          | `text-sm font-medium text-foreground` (with optional `text-xs text-muted-foreground` subtitle) |
| Type badge             | `Badge variant={manual ? "default" : "secondary"}` — "Manual" / "Rule-based" |
| Status badge           | `Badge variant={active ? "default" : "secondary"}` — "Active" / "Hidden" |
| Product count          | `text-sm text-muted-foreground` — "{count} / {limit}"                 |
| Row reorder buttons    | `Button variant="ghost" size="icon" className="size-7"` with `size-3.5` arrows |
| Action buttons         | `Button variant="ghost" size="icon" className="size-8"` — edit (`PencilIcon`), toggle (`EyeOffIcon`/`EyeIcon`), delete (`text-destructive hover:text-destructive`) |
| Delete wrapper         | `ConfirmDeleteDialog` wraps delete button                              |
| Empty state            | `rounded-lg border border-border py-16 text-center` — "No landing sections yet" + create button |
| Loading state          | `useTransition` for all mutations                                     |

**Pattern notes:**
- Exactly matches `HotPicksWorkspace` layout: `flex flex-col gap-6` page, title + subtitle + action button header, raw `Table` inside `rounded-lg border border-border`, `ConfirmDeleteDialog` for deletes, `router.refresh()` after mutations.
- Edit button links to `/admin/landing-sections/{id}/edit` (separate page, not split-view inline editor — matches brand/product workspace pattern for forms).
- Type badge: manual = `variant="default"` (solid), rule = `variant="secondary"` (muted) — same approach as active/hidden badges.
- Rule-based rows show the category name in `text-xs text-muted-foreground` beside the type badge.
- Product count column shows `{actual} / {limit}` so admins can see at a glance which sections are underfilled.
- Empty state matches the exact same visual structure as `HotPicksWorkspace` (centered text + CTA button).

## Admin Landing Section Form — Manual + Rule Editor

File: `components/admin/landing-sections/landing-section-form.tsx`
Last updated: 2026-07-10

| Property               | Class / Behavior                                                     |
| ---------------------- | ------------------------------------------------------------------- |
| Form layout            | `flex flex-col gap-6`                                                |
| Text fields            | Title (`Input`), Subtitle (`Input`), Slug (`Input`), Product limit (`Input type="number"`) |
| Active toggle          | `Switch` + `Label` in a `flex items-center gap-3` row                |
| Type toggle            | Two `Button` group: "Manual curation" / "Rule-based" — `variant={active ? "default" : "outline"}` |
| Layout mode toggle     | Two `Button` group: "Grid" / "Carousel" — `variant={active ? "default" : "outline"}` (common to both types) |
| Layout columns         | `Select` — 3 / 4 / 5 ("Products per row"); stored as `columns`, applied to large screens (mobile 2 / tablet 3 fixed) |
| Manual product list    | `rounded-lg border border-border` — each row: order up/down arrows + position number + thumbnail + name + remove button |
| Manual add button      | `Button variant="outline" size="sm"` with `PlusIcon` — opens `ProductPickerDialog` |
| ProductPickerDialog    | Shared component with configurable title/description — single-select, searchable, paginated |
| Rule category select   | `Select` with "All categories" default + category list               |
| Rule brands multi-select | `ScrollArea h-44 rounded-lg border border-border p-2` listing brands as `<label>` rows with native `<input type="checkbox" className="accent-primary size-4">`; "All brands" = empty array = no filter; shows "N selected" count |
| Rule min discount      | `Input type="number" min={0} max={100}` — optional                   |
| Rule max discount      | `Input type="number" min={0} max={100}` — optional ("up to X% off"); range 0–100 (NOT capped at 40, so 40/60/90 are all valid) |
| Rule sort by           | `Select` — biggest discount, newest, best selling, price low to high |
| Error display          | `rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive` |
| Submit button          | Primary `Button` — "Create section" or "Save changes"               |

**Pattern notes:**
- Manual and rule sections are mutually exclusive types — switching hides the other's fields.
- Rule-based products are computed at render time by `getActiveLandingSections`: category filter (single), brand filter (`inArray(product.brandId, rule.brandIds)` — product matches ANY selected brand), min/max discount (two `EXISTS` variant-discount checks bounded by `rule.minDiscountPercent` / `rule.maxDiscountPercent`), then `sortBy`.
- `landingSectionRule` stores `brand_ids text[]` (nullable) and `max_discount_percent integer` (nullable) — added via migration `0015_flippant_rogue.sql`. Both persisted by `createLandingSection` / `updateLandingSection`.
- Product reorder uses the same up/down arrow pattern as `HotPicksWorkspace` rows: `ArrowUpIcon`/`ArrowDownIcon` ghost buttons with position number.
- Product thumbnail uses `size-10` matches the picker dialog and table row pattern.
- Product list uses raw `rounded-lg border border-border` (no Card wrapper) — matches admin table pattern.
- Rule section type selected by default when admin switches from manual to rule — no persistence of old manual data when switching.
- The form is a controlled component (own state, not `react-hook-form`) — simpler than the split-view editor panels since this is a dedicated form page, not an inline panel.
- Brand multi-select uses `accent-primary` (theme token, not a hardcoded hex) to comply with the no-hardcoded-color rule.

## Admin Product Picker Dialog (Shared)

File: `components/admin/product-picker-dialog.tsx`
Last updated: 2026-07-10

| Property               | Class / Behavior                                                     |
| ---------------------- | ------------------------------------------------------------------- |
| Container              | shadcn `Dialog` + `DialogContent className="sm:max-w-lg"`            |
| Title                  | `DialogTitle` — configurable via `title` prop                        |
| Description            | `DialogDescription` — configurable via `description` prop            |
| Search input           | `Input placeholder="Search products..."` with `autoFocus`            |
| List container         | `ScrollArea className="max-h-80"`                                    |
| List item row          | `<button>` with `flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted disabled:opacity-40` |
| List item thumb        | `size-10 shrink-0 overflow-hidden rounded-md bg-muted` + `<img>` or 🐾 fallback |
| List item name         | `truncate font-medium text-foreground`                               |
| List item brand        | `truncate text-xs text-muted-foreground`                             |
| Already-added label    | `ml-auto shrink-0 text-xs text-muted-foreground` — "Already added"   |
| Load more button       | `Button variant="ghost" className="mt-1 w-full"`                     |
| Fetch strategy         | Debounced 600ms search → `searchProductsForPicker` action, 10/page, append on "Load more" |
| Empty state            | "No products match your search."                                     |

**Pattern notes:**
- Exactly matches `AddHotPickDialog` visual and behavioral patterns since it was extracted from it.
- Reusable across the app: hot picks (single add) and landing sections (single add per picker open).
- Debounce reduced from 1000ms to 600ms for snappier search feel.
- `existingProductIds` set disables already-selected products with "Already added" label.

## Admin Landing Section Pages (New + Edit)

Files: `app/admin/landing-sections/new/page.tsx`, `app/admin/landing-sections/[id]/edit/page.tsx`
Last updated: 2026-07-10

| Property               | Class / Behavior                                                     |
| ---------------------- | ------------------------------------------------------------------- |
| New page               | Auth-guarded server component — fetches categories + picker products, renders `LandingSectionForm` in create mode |
| Edit page              | Auth-guarded server component — fetches section by ID + categories + picker products + existing product details, pre-populates form |
| Category fetch         | `db.select({ id, name }).from(category).orderBy(category.name)` — for rule type category dropdown |
| Picker products        | `getProductsForPicker({ pageSize: 200 })` — provides `availableProducts` list for manual product list |
| Existing products      | `getProductsByIds(productIds)` — ensures selected products appear in `availableProducts` even if not in first 200 |
| Not found state        | "Section not found." in `p-8 text-muted-foreground` when section ID doesn't exist |

## Public Landing Section Rows

File: `components/root/landing-section-rows.tsx`
Last updated: 2026-07-10

| Property               | Class / Behavior                                                     |
| ---------------------- | ------------------------------------------------------------------- |
| Component type         | Server component (no `"use client"`); carousel mode delegates to `LandingSectionCarousel` (client) |
| Section container      | `mx-auto max-w-7xl px-4 pt-14 md:pt-16` (matches `HotPicksSection`)  |
| Header row             | `flex items-end justify-between gap-4` — title/subtitle left, "View all" `Link href="/shop"` right (lightweight, no rule deep-linking) |
| Title                  | `text-xl font-bold text-foreground md:text-2xl`                     |
| Subtitle               | `text-sm text-muted-foreground mt-1`                                |
| Layout: grid mode      | `grid grid-cols-2 gap-4 sm:grid-cols-3 {3\|4\|5}-col` via static `lg:grid-cols-*` map (Tailwind can't generate dynamic classes) |
| Layout: carousel mode  | `<LandingSectionCarousel columns products>` — embla `Carousel` with `CarouselContent`/`CarouselItem` (basis `basis-1/2 sm:basis-1/3 lg:basis-1/{3\|4\|5}` via static map) + `CarouselPrevious`/`CarouselNext` arrows only (no autoplay, no dots) |
| Product cards          | `<ProductCard>` rendered directly in grid or inside `CarouselItem`   |
| Empty state            | Returns `null` when `sections.length === 0`                          |

**Pattern notes:**
- Each section reads `displayMode` + `columns` from `getActiveLandingSections` (`LandingSectionPublic`) to choose grid density or a swipeable carousel.
- Carousel mode delegates to `LandingSectionCarousel` (client component using the shadcn `Carousel`/embla primitive) so the rest of `LandingSectionRows` stays a server component.
- Column counts (3/4/5) map to **static** Tailwind classes (`lg:grid-cols-3/4/5` and `lg:basis-1/3/4/5`) — never build class names dynamically, since Tailwind's content scanner won't generate them.
- "View all" is a lightweight `Link href="/shop"` (right-aligned in the header); category/brand deep-linking from rule filters is a future enhancement, intentionally out of scope.
- Multiple sections stack vertically, each with its own title and optional subtitle.
- Empty sections (rule-based with 0 matching products) are filtered out by the query layer — no empty section wrappers appear.
- Positioned between Hot Picks and Category Section on the home page.

### Landing Section Carousel

File: `components/root/landing-section-carousel.tsx`
Last updated: 2026-07-11

| Property           | Class / Behavior                                                     |
| ------------------ | ------------------------------------------------------------------- |
| Component type     | Client component (`"use client"`); wraps shadcn `Carousel` (embla)   |
| Container          | `Carousel opts={{ align: "start" }} className="w-full"`             |
| Track / gutter     | `CarouselContent className="-ml-4"` (matches grid `gap-4` rhythm)    |
| Slide basis        | `pl-4 basis-1/2 sm:basis-1/3 lg:basis-1/{3\|4\|5}` via static map (`itemBasis`) — never dynamic |
| Arrow buttons      | `CarouselPrevious` / `CarouselNext` — shadcn `Button` `variant="outline"` `size="icon-sm"` `rounded-full`, absolute `-left-12` / `-right-12`, `touch-manipulation`, `disabled` when edge reached |
| Autoplay / dots    | None — arrows-only swipe, intentionally no autoplay and no dot indicators |
| Cards              | `<ProductCard>` per `CarouselItem`                                   |

**Pattern notes:**
- This is the carousel-mode renderer for a landing section; it mirrors the grid-mode density (`columns` 3/4/5 → `lg:basis-1/*`) so the two modes stay visually interchangeable.
- Mobile is always 2-up (`basis-1/2`) and tablet always 3-up (`sm:basis-1/3`); only the large-screen basis changes with `columns` — same rule as the grid (`grid-cols-2` / `sm:grid-cols-3` / `lg:grid-cols-*`).
- Basis classes MUST be static strings in `itemBasis` (Tailwind can't emit `lg:basis-1/${n}`); do not concatenate.
- Arrow buttons inherit the project's `Button` outline/icon-sm/`rounded-full` style, so they already match the design system — no custom colors or radii.
- Carousel mode keeps `LandingSectionRows` a server component; only this leaf is a client component.

## Admin Add Hot Pick Dialog

File: `components/admin/hot-picks/add-hot-pick-dialog.tsx`
Last updated: 2026-07-09

| Property               | Class / Behavior                                                     |
| ---------------------- | ------------------------------------------------------------------- |
| Trigger / container    | shadcn `Dialog` + `DialogContent className="sm:max-w-lg"`            |
| Title                  | `DialogTitle` — "Add product to Hot Picks"                          |
| Description            | `DialogDescription` — hint to search and select a product           |
| Search input           | `Input placeholder="Search products..."` with `autoFocus`            |
| List container         | `ScrollArea className="max-h-80"`                                   |
| List item row          | `flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-muted` (a `<button>`) |
| List item thumb        | `size-10 shrink-0 overflow-hidden rounded-md bg-muted` + `<img className="size-full object-cover">` |
| List item thumb empty  | `text-muted-foreground/40 text-lg` 🐾 emoji fallback                 |
| List item name         | `truncate font-medium text-foreground`                              |
| List item brand        | `truncate text-xs text-muted-foreground`                            |
| Already-added label    | `ml-auto shrink-0 text-xs text-muted-foreground` — "Already added"   |
| Loading state          | `Loader2Icon className="size-5 animate-spin text-muted-foreground"` centered `py-8` |
| Empty state            | `text-center text-sm text-muted-foreground py-8` — "No products match your search." |
| Load more button       | `Button variant="ghost" className="mt-1 w-full"` — `{loadingMore ? <Loader2Icon size-3.5 spin/> + "Loading..." : "Load more (N more)"}` |
| Disabled row           | `disabled:cursor-not-allowed disabled:opacity-40` (already-added or parent `disabled`) |
| Fetch strategy         | Self-fetching client component — debounced 1000ms search → `searchProductsForPicker` server action, 10 per page, append on "Load more" |
| State reset            | On `open`, resets query/items/page/totalPages and fetches page 1    |

**Pattern notes:**
- List item visual language matches the Hot Picks table rows exactly: `size-10 rounded-md bg-muted` thumbnail, `text-sm font-medium text-foreground` name, `text-xs text-muted-foreground` brand, 🐾 fallback — so the picker and the table look like one system.
- The product row button reuses the same `rounded-lg px-3 py-2 hover:bg-muted` hover treatment found across admin list rows (category tree, brand list, product list use `rounded-lg ... hover:bg-muted/30`).
- "Load more" uses `variant="ghost"` full-width button — consistent with the lightweight, non-destructive secondary action style.
- Uses the global `Input`/`Button`/`Dialog`/`ScrollArea` primitives (no bespoke styling), keeping it aligned with all other admin dialogs.
- Debounce (1000ms) prevents per-keystroke server calls; the search bar in the public header uses the same 1000ms debounce, so the timing is consistent project-wide.
- No `Card` wrapper inside the dialog — content is laid out directly in `DialogContent` like other admin dialogs.

## Admin Back Button (Global)

File: `components/ui/back-button.tsx`
Last updated: 2026-07-10

| Property       | Class / Behavior                                                   |
| -------------- | ----------------------------------------------------------------- |
| Component      | `"use client"` — `BackButton` (named export)                      |
| Props          | `href?: string`, `className?: string`, `children?: ReactNode`     |
| Icon           | `ArrowLeftIcon` from lucide-react with `data-icon="inline-start"` |
| Button variant | `outline` (shadcn ui button)                                      |
| Navigation     | If `href` provided → `router.push(href)`; otherwise → `router.back()` |
| Default label  | "Back" (overridable via `children`)                               |

**Pattern notes:**
- Reusable globally; placed in `components/ui/` since it is a generic navigation primitive (not admin-specific).
- Uses `Button variant="outline"` to visually communicate "secondary / cancel" action, matching the admin convention for non-primary buttons.
- Icon uses `data-icon="inline-start"` so the Button component applies its standard icon-left padding (`has-data-[icon=inline-start]:pl-2`).
- For server component pages, mount directly as a child element — the component self-registers `"use client"`.
- Avoids `router.replace` so the user can press browser back to return to the previous page.

## Pagination (Global Numbered Pager)

File: `components/ui/pagination.tsx`
Last updated: 2026-07-10

| Property       | Class / Behavior                                                   |
| -------------- | ----------------------------------------------------------------- |
| Component      | `"use client"` — `Pagination` (named export)                      |
| Props          | `page: number`, `totalPages: number`, `onPageChange: (p: number) => void`, `className?: string` |
| Guard          | Returns `null` when `totalPages <= 1` (callers don't need a conditional wrapper) |
| Window size    | Up to 5 page-number buttons, centered on the current page (`Math.max(1, Math.min(page - 2, totalPages - 4))`) |
| Prev button    | `Button variant="outline" size="sm"` — disabled at page 1, icon `ChevronLeftIcon` |
| Page buttons   | `Button size="sm" className="min-w-9"` — `variant="default"` for active page, `variant="outline"` otherwise |
| Next button    | `Button variant="outline" size="sm"` — disabled at last page, icon `ChevronRightIcon` |
| Container      | `div className="flex items-center justify-center gap-2"` plus caller's `className` (e.g. `mt-8`) |

**Usages (replaced inline pagers):**

| Caller                                          | File                              | `className` | `totalPages` source      |
| ----------------------------------------------- | --------------------------------- | ----------- | ------------------------- |
| Shop / Category product listing                 | `components/root/product-listing.tsx` | `mt-8`   | `initialTotalPages` prop  |
| Search results                                  | `components/root/search-results.tsx` | `mt-8`   | `initialTotalPages` prop  |
| Admin Hot Picks workspace                       | `components/admin/hot-picks/hot-picks-workspace.tsx` | (none) | `totalPages` prop |
| Admin Bookings dashboard                        | `components/admin/bookings/bookings-workspace.tsx` | (none) | `totalPages` prop (server-side) |
| Admin Orders dashboard                         | `components/admin/orders/orders-workspace.tsx` | (none) | `totalPages` prop (server-side) |

**Pattern notes:**
- Pure presentational — no router, search params, or URL logic inside. The caller supplies `onPageChange` (usually a `goToPage` function that calls `router.push(...)`). This makes it usable with any page state management (URL search params, local `useState`, or server actions).
- The 5-window algorithm preserves the exact pre-refactor UX: shows at most 5 numbered buttons, no ellipsis. For large page counts the window slides to stay centered on the current page, capping at the start or end when near boundaries.
- Can be dropped into any list UI where `page` and `totalPages` are computed — future features just need to pass the three props.

## Services Booking Admin (Split-View + Slot Preview)

Files: `app/admin/providers/page.tsx`, `components/admin/providers/providers-workspace.tsx`, `components/admin/providers/provider-editor-panel.tsx`
Last updated: 2026-07-12

| Element | Class / Behavior |
|---------|------------------|
| Layout | Split-view `grid xl:grid-cols-[380px_minmax(0,1fr)]` — list card (left) + editor panel (right); mirrors categories/brands workspace pattern |
| List header action | `Button variant="outline" gap-2` "Generate slots" (triggers `triggerSlotGeneration()` for all providers) |
| Editor "Generate slots" | `Button variant="outline" size="sm" gap-2` next to "Add template" header button |
| Open slots preview | `flex max-h-56 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-border p-3` of `Badge`-style chips: `rounded-md bg-muted px-2 py-1 text-xs` showing `toLocaleString({ month, day, hour, minute })` |
| Blackout list | `flex flex-col gap-2` of `rounded-lg border border-border px-3 py-2` rows; date range + optional reason; delete via `ConfirmDeleteDialog` (children trigger) |
| Blackout add dialog | `Dialog` with two `type="date"` `Input` (start/end) + optional reason `Input` |
| Provider photo | `ImageUploadField` (reusable) — `label`, `value`, `subfolder="providers"`, `uploadAction={uploadImageAction}`, `onChange` |

**Pattern notes:**
- No `/admin/providers/[id]` route — all editing happens in the inline `ProviderEditorPanel` (consistent with Stage 1 split-view architecture; do not introduce a per-id route).
- Slot/blackout data is precomputed in the server page (`getOpenSlots`, `getProviderBlackouts`) and passed down as props — admin-panel scale, no lazy loading.
- Generation has two paths: (1) admin-triggered `triggerSlotGeneration` for manual runs, and (2) an automated scheduler — the `GET /api/cron/generate-slots` route (Bearer `CRON_SECRET`) plus the daily `.github/workflows/slot-generation.yml` GitHub Actions workflow (00:17 UTC). The core logic in `lib/services/generate-slots.ts` is framework-agnostic and powers both.
- Server actions return `{ success, message }` / `{ success, generatedCount }`; UI toasts success/error and calls `router.refresh()`.

## Services Booking — Customer Flow (Consult Vet)

Files: `app/(root)/consult-vet/page.tsx`, `app/(root)/consult-vet/book/[serviceId]/page.tsx`, `app/(root)/consult-vet/book/[serviceId]/[slotId]/page.tsx`, `app/(root)/consult-vet/confirmation/[bookingId]/page.tsx`, `app/(root)/consult-vet/payment/[transactionRef]/page.tsx`, `components/root/booking-details-form.tsx`, `components/root/simulated-payment-form.tsx`
Last updated: 2026-07-12

| Element | Class / Behavior |
|---------|------------------|
| Service selection | `grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4` of `Card`s grouped by `deliveryMode` under a `uppercase tracking-wide text-muted-foreground` heading; each card shows name (h3), description, `₹{price} · {duration} min`, `Badge variant="secondary"` for delivery mode, and a `Button asChild size="sm"` "Book" linking to `/consult-vet/book/{id}` |
| Provider picker | `flex flex-wrap gap-3` of `Link` chips: active = `border-primary bg-primary/5`, inactive = `border-border hover:bg-muted/40`; each chip `rounded-lg border px-4 py-3 text-sm` with provider name |
| Slot list | Grouped by day via `Map<string, SlotRow[]>` keyed by `toLocaleDateString({ weekday, long, year, numeric, month, short, day, numeric })`; each day heading `text-sm font-medium text-foreground`, slots = `Link` chips `rounded-md border border-border bg-card px-3 py-2 text-sm hover:border-primary` showing `toLocaleTimeString({ hour: "2-digit", minute: "2-digit" })` |
| Details/confirm | `Card` → `CardContent p-5` wrapping `BookingDetailsForm`; "← Back to slots" `text-sm text-muted-foreground hover:text-foreground` link above an `h1 text-2xl font-semibold tracking-tight` "Your details" |
| Booking summary rows | `flex items-center justify-between gap-4 border-t border-border pt-3 first:border-0 first:pt-0`; label `text-sm text-muted-foreground`, value `text-right text-sm font-medium text-foreground`; status uses `Badge variant={isPending ? "outline" : "default"}` |
| Simulated payment | `rounded-lg border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground` explainer box above `gap-3` `Pay {currency} {amount}` (`Button`) + `Cancel` (`Button variant="outline"`) |

**Pattern notes:**
- All dynamic pages wrap their data-fetching inner component in `<Suspense>` (PPR) because `next.config` has `cacheComponents: true` — `export const dynamic = "force-dynamic"` is INCOMPATIBLE and must not be used on these routes.
- Guest vs logged-in: `BookingDetailsForm` collects `guestName`/`guestEmail`/`guestPhone` only when no session; when a session exists it shows "Booking as {name} ({email})" and omits the guest fields. Ownership is resolved server-side in `initiateBooking` (never trust a client `userId`).
- `initiateBooking` returns `{ success, bookingId, redirectUrl? }`; the form `window.location.href`s to `redirectUrl` for upfront payments (eSewa redirect / simulated payment page) and `router.push`es to the confirmation page for `pay_later`.
- Currency is `NPR` (eSewa). Prices stored as `text` in the DB; always `Number(...)` before formatting with `.toFixed(2)`.
- Empty/edge states: no services → "No services are available for booking yet."; no providers → "No providers currently offer this service."; no slots → "No open slots for {provider} right now. Please check back later or pick another provider."; missing provider → "Missing provider selection. Choose a provider." link.
- Live in `app/(root)/consult-vet/**` (public, no admin guard). Booking logic is in `actions/bookings.ts`.

## Consult-Vet Skeleton Loaders (Suspense Fallbacks)

Files: `app/(root)/consult-vet/page.tsx` (`ConsultVetSkeleton`), `app/(root)/consult-vet/book/[serviceId]/page.tsx` (`BookServiceSkeleton`), `app/(root)/consult-vet/book/[serviceId]/[slotId]/page.tsx` (`BookSlotSkeleton`)
Last updated: 2026-07-14

| Element | Class / Behavior |
|---------|------------------|
| Primitive | `Skeleton` from `components/ui/skeleton.tsx` (`animate-pulse rounded-md bg-muted`) |
| Page header | `Skeleton h-7 w-48` title + `Skeleton mt-2 h-4 w-80 max-w-full` subtitle |
| Service section heading | `Skeleton mb-3 h-4 w-28` (uppercase tracking-wide placeholder) |
| Service card | `grid gap-4 sm:grid-cols-2 lg:grid-cols-3` of `Card`s; each card: `Skeleton h-5 w-2/3` name, `Skeleton h-5 w-16 rounded-full` delivery badge, `Skeleton h-4 w-full` + `h-4 w-4/5` description lines, `Skeleton h-4 w-24` price, `Skeleton h-8 w-16 rounded-md` Book button |
| Provider picker | `flex flex-wrap gap-3` of `Skeleton size-10 shrink-0 rounded-full` avatar + `Skeleton h-4 w-24` name + two `Skeleton h-3 w-full`/`w-3/4` lines |
| Slot list | `Skeleton mb-3 h-4 w-36` day heading + `flex flex-wrap gap-2` of `Array.from({length:8}).map` `Skeleton h-9 w-20 rounded-md` chips |
| Details form | `Skeleton size-8 rounded-md` back arrow + `Skeleton mt-4 mb-6 h-7 w-36` heading; labeled rows `Skeleton h-4 w-20` + `Skeleton h-10 w-full rounded-md` (name/email/phone/notes) + `Skeleton h-20 w-full rounded-md` textarea + `Skeleton h-10 w-32 rounded-md` submit |

**Pattern notes:**
- Each booking page renders its real content inside `<Suspense fallback={<XSkeleton />}>` so PPR (cacheComponents) streams a layout-identical placeholder instead of a "Loading…" string.
- Skeleton markup MIRRORS the real layout's responsive grids and conditional sections (provider chips only appear when a provider is selected; notes field only for guests), so the fallback reserves the same vertical space and avoids layout shift.
- Grid breakpoints match the loaded content exactly: service cards `sm:grid-cols-2 lg:grid-cols-3`, slot/provider chips `flex-wrap gap-2`/`gap-3`.
- No theme colors are hardcoded — all placeholders use the shared `bg-muted` Skeleton surface.

## Skeleton (Global Primitive)

File: `components/ui/skeleton.tsx`
Last updated: 2026-07-14

| Property | Class / Behavior |
|----------|------------------|
| Component | `Skeleton` (named export) — `div` with `data-slot="skeleton"` |
| Base style | `animate-pulse rounded-md bg-muted` (theme token, no hardcoded hex) |
| Props | Spreads `React.ComponentProps<"div">` + `className` (size/shape overrides via `cn`) |

**Pattern notes:**
- The single, project-wide loading primitive — used by consult-vet Suspense fallbacks (above) and any future streamed view.
- Override shape/size only through `className` (e.g. `size-8 rounded-full`, `h-10 w-full`); never add a new loading component with its own color.

## Admin Bookings Workspace

File: `components/admin/bookings/bookings-workspace.tsx`
Last updated: 2026-07-14

| Element | Class / Behavior |
|---------|------------------|
| Page layout | `flex flex-col gap-6` (matches admin workspace family) |
| Header | `flex items-center justify-between` — `h1 text-2xl font-semibold tracking-tight text-foreground` "Bookings" + `text-sm text-muted-foreground` subtitle |
| Pending-refund banner | `rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3` + `text-sm font-medium text-destructive` — "N booking(s) need manual refund follow-up" (only when `pendingManualCount > 0`) |
| Filter row | `flex flex-wrap items-center gap-3` — two `Select w-48`/`w-44` (provider, status, each with `__all__` default item) + date-range `Input type="date" w-40` pair (From–To) + `Button variant="outline" size="sm"` "Today" + conditional `Button variant="ghost" size="sm" gap-1` "Clear" (`XIcon size-3`) |
| Table | `rounded-lg border border-border overflow-x-auto` > raw `<table className="w-full text-sm">`; head row `bg-muted/30` with `text-muted-foreground` left-aligned cells (Date/Time, Service, Provider, Customer, Status, Payment, Actions-right) |
| Status badge | `Badge variant={STATUS_VARIANT[status]}` — `pending_payment`=`outline`, `confirmed`=`default`, `cancelled`=`destructive`, `completed`=`secondary` |
| Customer badge | `Badge variant={guest ? "outline" : "secondary"} text-[10px]` — "Guest" / "Account" |
| Refund badge | Shows only when `refundStatus !== "not_applicable"`; `variant={destructive\|default} text-[10px]` — "Refund pending" / "Refunded" / "Refund failed" |
| Payment cell | `text-xs text-muted-foreground` label from `formatPaymentMethod(b.paymentModeChoice, b.paymentMode)` ("Pay upfront" / "Pay at appointment" / "Both") — resolves the customer's actual choice when the service is `both` (never prints the raw config) |
| Action buttons | `flex items-center justify-end gap-1`; `Button variant="ghost" size="icon"` with `EyeIcon size-4` (view), `XCircleIcon size-4 text-destructive` (cancel, hidden when cancelled/completed), `CheckCircleIcon size-4 text-green-600` (complete, only when `confirmed`); delete = `ConfirmDeleteDialog` wrapping `Trash2Icon` ghost button, OR a `disabled` `Trash2Icon` ghost button (title="Paid bookings must be cancelled and refunded, not deleted") when `paymentStatus === "success"` |
| Empty state | `text-sm text-muted-foreground` — "No bookings found." |
| Pagination | `<Pagination page totalPages onPageChange={goToPage} />` after the table |

**Pattern notes:**
- Filters drive the URL via `updateFilters` (`router.push("/admin/bookings?...")`); `page` resets to `"1"` on any filter change, preserved on page change. `goToPage` preserves active filters — fully stateless server-side pagination.
- Detail view is a raw `<Dialog>` (`DialogContent sm:max-w-lg`) with `DetailRow` (label `text-muted-foreground` / value `text-right font-medium text-foreground`) rows; footer exposes Cancel / Mark Completed / Mark Refund Resolved conditionally.
- Cancel confirmation is a separate raw `<Dialog>` (`sm:max-w-md`) whose description adapts to whether payment was captured (explains auto-refund attempt + `pending_manual` fallback).
- Mutations run through `actions/bookings.ts`; on success `toast.success` + `router.refresh()`, on failure `toast.error`.
- Delete is gated by `paymentStatus === "success"` (disabled) — paid bookings must go through cancel+refund, never hard delete.
- The `text-green-600` complete icon is the one intentional non-token color in this workspace (semantic success affordance); all other states use theme `Badge`/`destructive` variants.

## Admin Orders Workspace

File: `components/admin/orders/orders-workspace.tsx`
Last updated: 2026-07-19

| Element | Class / Behavior |
|---------|------------------|
| Page layout | `flex flex-col gap-6` (matches admin workspace family) |
| Header | `flex items-center justify-between` — `h1 text-2xl font-semibold tracking-tight text-foreground` "Orders" + `text-sm text-muted-foreground` subtitle |
| Pending-refund banner | `rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3` + `text-sm font-medium text-destructive` — "N order(s) need manual refund follow-up" |
| Stuck-pending banner | `rounded-lg border border-muted bg-muted/30 px-4 py-3` + `text-sm text-muted-foreground` — "N order(s) have been awaiting payment for over 24 hours" |
| Filter row | `flex flex-wrap items-center gap-3` — status `Select w-44` (5 options + all), payment mode `Select w-48` (2 options + all), date-range `Input type="date" w-40` pair (From–To), `Button variant="outline" size="sm"` "Today", search `Input type="text" w-56`, conditional "Clear" `Button variant="ghost" size="sm gap-1"` |
| Table | `rounded-lg border border-border overflow-x-auto` > raw `<table className="w-full text-sm">`; head row `bg-muted/30` (Order #, Date, Customer, Items, Total, Status, Payment, Actions-right) |
| Status badge | `Badge variant={STATUS_VARIANT[status]}` — `pending_payment`=`outline`, `confirmed`/`shipped`=`default`, `cancelled`=`destructive`, `completed`=`secondary` |
| Customer badge | `Badge variant={guest ? "outline" : "secondary"} text-[10px]` — "Guest" / "Account" |
| Payment cell | `text-xs text-muted-foreground` label from `formatOrderPaymentMode()` + refund badge when applicable |
| Refund badge | Shows only when `refundStatus !== "not_applicable"`; `variant={destructive|default} text-[10px]` — "Refund pending" / "Refunded" / "Refund failed" |
| Action buttons | `EyeIcon size-4` ghost icon button (view) |
| Detail modal | `<Dialog sm:max-w-lg>` with `DialogHeader` (title + orderNumber), detail rows, items snapshot, subtotal+total, shipping address, notes. Footer: Cancel (pending_payment/confirmed), Mark Shipped (confirmed), Mark Completed (confirmed/shipped), Close |
| Cancel dialog | `<Dialog sm:max-w-md>` with conditional description: upfront→refund note, pay_on_delivery→no-refund. Footer: "Keep order" + "Cancel order" |
| Ship dialog | `<Dialog sm:max-w-md>` with optional carrier + tracking `Input` fields. Footer: Cancel + "Confirm Shipped" |
| Pagination | `<Pagination page totalPages onPageChange={goToPage} />` after the table |

**Pattern notes:**
- Mirrors `components/admin/bookings/bookings-workspace.tsx` exactly (filters drive URL, page resets to 1 on filter change, `DetailRow` layout, mutations via `actions/orders.ts`, `toast` + `router.refresh()` on success/failure).
- Action buttons are in the **detail modal footer** (not icon buttons in the table row) — the table only has an eye-icon "View" button, consistent with bookings.
- `isStuckPending` computed server-side in `getOrdersForAdmin` query to avoid React Compiler `Date.now()` impurity in client component.
- Cancel blocked once shipped (cancellable = `pending_payment`/`confirmed` only).
- Completed reachable from both `confirmed` AND `shipped` (covers COD orders that skip shipping).
- Tracking fields optional — carrier/tracking may not exist for all delivery methods.
- `"use client"` — cannot import `db/query/*` directly (pulls `pg`/`dns` into browser); all data flows through server actions.

## Booking Manage Page (Customer Self-Service)

Files: `app/(root)/bookings/manage/[token]/page.tsx`, `components/root/booking-manage-actions.tsx`
Last updated: 2026-07-16

| Element | Class / Behavior |
|---------|------------------|
| Page shell | `mx-auto max-w-2xl px-4 py-8` |
| Heading | `text-2xl font-semibold tracking-tight text-foreground` "Manage your booking" + `text-sm text-muted-foreground` subtitle |
| Detail card | `Card` → `CardContent flex flex-col gap-4 p-5` |
| Status badge | `Badge variant={cancelled? "destructive" : completed? "secondary" : "default"}` |
| Detail rows | `flex items-center justify-between gap-4 border-t border-border pt-3 first:border-0 first:pt-0`; label `text-sm text-muted-foreground`, value `text-right text-sm font-medium text-foreground` |
| Price cell | `₹${Number(servicePrice).toFixed(2)}` (text stored as string; `Number()` before format) |
| Payment cell | Composed label via `formatPaymentMethod(paymentModeChoice)`: `… · Paid` / `… · Awaiting payment` / `… · Payment failed` |
| Refund note | `border-t border-border pt-3` + `text-sm text-muted-foreground` (only when `refundStatus !== "not_applicable"`) |
| Action row | `mt-6 flex items-center justify-center gap-3` — `<BookingManageActions>` + `Button asChild variant="outline"` → `/consult-vet` "Book another service" |
| Lead-time logic | `cancelDeadline = startsAt - 2h`; `cancellable`/`reschedulable` = status `confirmed` AND `now < cancelDeadline` (mirrors `CANCEL_LEAD_MINUTES = 120`) |

**Pattern notes:**
- This is the public, token-gated equivalent of the admin booking detail dialog — same `Row` layout convention as the admin `DetailRow`, but as a plain flex column (not a Dialog).
- `getBookingByManageToken(token)` resolves the booking; `notFound()` on miss. Wrapped in `<Suspense>` (PPR, `cacheComponents: true`) with a minimal inline `text-sm text-muted-foreground` "Loading…" fallback.
- Cancel/reschedule buttons are hidden (not disabled) when outside the lead-time window or wrong status — `BookingManageActions` returns `null` when `isCancelled`.
- Status labels map: `pending_payment`→"Awaiting payment", `confirmed`→"Confirmed", `cancelled`→"Cancelled", `completed`→"Completed".

## Booking Manage Actions (Cancel Confirm)

File: `components/root/booking-manage-actions.tsx`
Last updated: 2026-07-16

| Element | Class / Behavior |
|---------|------------------|
| Component | `"use client"` — `BookingManageActions` (named export); props `token`, `cancellable`, `reschedulable`, `isCancelled` |
| Reschedule button | `Button variant="outline"` → `router.push(\`/bookings/manage/${token}/reschedule\`)` (rendered only when `reschedulable`) |
| Cancel button | `Button variant="destructive"` with `disabled={isPending}`; label `isPending ? "Cancelling…" : "Cancel booking"` |
| Cancel confirm Dialog | `DialogContent sm:max-w-md`; title "Cancel booking"; description warns refund may need manual follow-up |
| Footer | `Button variant="outline"` "Keep booking" (closes) + `Button variant="destructive"` "Cancel booking" (calls `cancelBookingByToken`) |
| Mutations | `useTransition` → `cancelBookingByToken(token)`; `toast.success`/`toast.error` + `router.refresh()` on success |

**Pattern notes:**
- The "cancel" action requires an explicit confirm Dialog (customer-facing, irreversible slot release) — parallel to the admin cancel-confirm Dialog but standalone here.
- `reschedulable` is passed in from the server page (already lead-time checked); the component only toggles visibility.
- Returns `null` entirely when `isCancelled` so no dead controls linger on a cancelled booking.

## Find Booking Page

Files: `app/(root)/bookings/find/page.tsx`, `components/root/booking-find-form.tsx`
Last updated: 2026-07-16

| Element | Class / Behavior |
|---------|------------------|
| Page shell | `mx-auto max-w-md px-4 py-8` (narrower than manage page) |
| Heading | `text-2xl font-semibold tracking-tight text-foreground` "Find your booking" + `text-sm text-muted-foreground` subtitle |
| Card | `Card` → `CardContent p-5` wrapping `<BookingFindForm>` |
| Email field | `Label` + `Input type="email" required placeholder="you@example.com"` |
| Code field | `Label` + `Input required maxLength={8} className="uppercase" placeholder="e.g. A1B2C3"` |
| Submit | `Button type="submit" disabled={isPending}` — `isPending ? "Searching…" : "Find my booking"` |

**Pattern notes:**
- `BookingFindForm` is `"use client"`; on submit calls `findBookingByConfirmation(email, code)`. Success → `router.push(\`/bookings/manage/${token}\`)`.
- Rate-limit rejection returns `reason: "rate_limited"` with a longer toast (`duration: 8000`); wrong-code path returns the same generic message as a normal error (`toast.error`).
- The code `Input` is forced uppercase via `className="uppercase"` (no separate transform logic) — the server normalizes case.

## Customer Reschedule Flow

Files: `app/(root)/bookings/manage/[token]/reschedule/page.tsx`, `app/(root)/bookings/manage/[token]/reschedule/[slotId]/page.tsx`, `components/root/reschedule-confirm.tsx`
Last updated: 2026-07-16

| Element | Class / Behavior |
|---------|------------------|
| Route shell | `mx-auto max-w-2xl px-4 py-8`; both pages wrapped in `<Suspense>` with inline "Loading…" fallback |
| Header | `flex items-center gap-2` — `<BackButton href={...}>` + `h1 text-2xl font-semibold tracking-tight text-foreground` |
| Slot list page | Current appointment `Card` (`CardContent flex flex-col gap-2 p-5`) + "Available slots" `h2 text-sm font-medium uppercase tracking-wide text-muted-foreground` |
| Slot grouping | `Map<dayKey, SlotRow[]>` keyed by `toLocaleDateString({ weekday:"long", year:"numeric", month:"short", day:"numeric" })`; each day `h3 text-sm font-medium text-foreground` + `flex flex-wrap gap-2` of `<Link>` chips |
| Slot chip | `rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground transition-colors hover:border-primary` showing `toLocaleTimeString({ hour:"2-digit", minute:"2-digit" })`; links to `…/reschedule/${slot.id}` |
| Empty state | `text-sm text-muted-foreground` "No other open slots for {provider} right now…" |
| Confirm page | Two `Card`s: "Current time" value `line-through`, "New time" plain; shared service/provider/pet block `border-t border-border pt-3` |
| Confirm button | `<RescheduleConfirm token slotId>` → `Button disabled={isPending}` `isPending ? "Rescheduling…" : "Confirm reschedule"`; success `toast.success` + `router.push(\`/bookings/manage/${token}\`)` |

**Pattern notes:**
- Lead-time guard is enforced server-side on BOTH reschedule pages: if `!reschedulable` (status ≠ `confirmed` OR within `CANCEL_LEAD_MINUTES` of `startsAt`) → `redirect(\`/bookings/manage/${token}\`)`. The slot-confirm page additionally re-validates the target slot (provider match, not blocked, not booked) → redirect back to the slot list on mismatch.
- `getReschedulableSlots(booking.id)` excludes the booking's current slot and applies `MIN_BOOKING_LEAD_MINUTES` to the target-slot window.
- Time chains use the same `formatSlot(date)` helper (weekday/year/month/day/hour/minute) as the manage page for visual consistency.

## Admin Bookings — Reschedule Dialog

File: `components/admin/bookings/bookings-workspace.tsx` (reschedule section)
Last updated: 2026-07-16

| Element | Class / Behavior |
|---------|------------------|
| Trigger | `Button variant="ghost" size="icon"` with `CalendarClockIcon className="size-4"` (hidden when cancelled/completed, mirroring the cancel button rule) |
| Dialog | `DialogContent sm:max-w-lg`; title "Reschedule Booking" + `DialogDescription` "{customer}'s {service} appointment" |
| Slot list | `flex flex-col gap-2 max-h-64 overflow-y-auto`; each slot a `Button variant="outline" className="justify-between" disabled={isRescheduling}` showing `toLocaleDateString({ weekday:"short", month:"short", day:"numeric" })` + time range `toLocaleTimeString({ hour:"2-digit", minute:"2-digit" })` |
| Loading / empty | `text-sm text-muted-foreground` — "Loading slots…" / "No other open slots for this provider right now." |
| Footer | `Button variant="outline" disabled={isRescheduling}` "Cancel" (closes) |

**Pattern notes:**
- Slots are fetched on open (`handleOpenReschedule`) via `getReschedulableSlotsForAdmin(booking.id)`; the dialog is controlled by `rescheduleTarget` state (null = closed).
- `handleReschedule(slotId)` calls `rescheduleBookingByAdmin(booking.id, slotId)` then clears `rescheduleTarget`; UI uses `window.confirm`? No — mutations toast + `router.refresh()`.
- Unlike customer flow, the admin path passes `{ enforceLeadTime: false }` so admins can move bookings inside the normal customer lead-time window.

## Provider Editor — Template Warning + Reconcile (Stage F)

File: `components/admin/providers/provider-editor-panel.tsx`
Last updated: 2026-07-16

| Element | Class / Behavior |
|---------|------------------|
| Template table status | `Badge variant={isActive ? "default" : "outline"} className="text-xs"` ("Active"/"Inactive"); row `border-b border-border last:border-0` |
| Editor header actions | `Button variant="outline" size="sm" gap-2` trio: "Generate slots" (`CalendarClockIcon size-3.5`), "Reconcile slots" (`{reconciling ? "Reconciling..." : "Reconcile slots"}`), "Add template" (`PlusIcon size-3.5`) |
| Template dialog warning | Conditional block (only when editing + `templateWarningCount > 0` + a day/time/duration field changed) — `rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive`; explains "N upcoming unbooked slot(s)… run Reconcile slots afterward" |
| Reconcile confirm Dialog | `DialogContent sm:max-w-md`; title "Reconcile Slots"; description "removes upcoming unbooked slots that no longer match… Booked appointments are never affected."; footer `Button variant="outline"` "Cancel" + `Button disabled={reconciling}` `Reconcile` |
| Reconcile result | `mt-4 flex flex-col gap-3`; silent-success block `rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground` ("Removed N… added M…" or "No changes needed"); stale-booked block `rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm` with `font-medium text-destructive` heading + `<ul>` of `{customerName} — {startsAt}` lines |

**Pattern notes:**
- The template **save** action does NOT auto-regenerate slots. The warning only appears when the change actually affects generated slots (day/time/duration — NOT the `isActive` toggle), and only counts upcoming *unbooked* slots via `templateWarningCount` set in `openTemplateDialog`.
- "Reconcile slots" is always available (independent of a pending edit). `handleReconcile` calls `reconcileSlotsForProviderAction(providerId)` → sets `reconcileResult { removed, added, staleBookedSlots }` and refreshes.
- The `isActive` toggle is intentionally excluded from the warning trigger: deactivating a template does not orphan already-generated slots.
- The data table for templates uses a raw `<table>` (not shadcn `Table`) consistent with the rest of the provider editor panel — do not swap to shadcn `Table` here.

## Booking Reports Page (Stage G)

Files: `app/admin/reports/page.tsx`, `components/admin/reports/reports-workspace.tsx`, `lib/format-currency.ts`
Last updated: 2026-07-16

| Element | Class / Behavior |
|---------|------------------|
| Page shell | `flex flex-col gap-6 p-4 md:p-6` (admin workspace family) |
| Header | `flex flex-col gap-4 md:flex-row md:items-center md:justify-between` — `h1 text-2xl font-semibold tracking-tight text-foreground` "Booking Reports" + `text-sm text-muted-foreground` `rangeLabel` (or "Updating…" while pending) + `Select w-[180px]` preset |
| Preset Select | Items `Last 7 days` / `Last 30 days` / `Last 90 days` / `This month` (values `7d`/`30d`/`90d`/`this_month`); `onValueChange` → `router.push(\`/admin/reports?range=${value}\`)` inside `useTransition` |
| Stat cards | `grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5`; each `Card` → `CardContent flex flex-col gap-2 p-4` with icon (`h-5 w-5 text-muted-foreground`) + `text-sm text-muted-foreground` label + `text-2xl font-semibold text-foreground` value |
| Stat metrics | Total Bookings (`BarChart3Icon`), Completed (`CheckCircle2Icon`), Cancelled (`XCircleIcon`), Revenue (`DollarSignIcon`, `formatCurrency`), Cancellation Rate (`TrendingDownIcon`, `${rate}%`) |
| Revenue caveat | `text-xs text-muted-foreground` note: revenue = captured payments only; uses current service prices (historical price changes not reflected) |
| Report tables | Three `Card`+`CardHeader`(`CardTitle`)+`CardContent` blocks using shadcn `Table`: "Bookings by Service", "Bookings by Provider" (cols: name / Bookings / Revenue right-aligned), "Bookings by Status" (cols: Status / Count right-aligned) |
| Empty table row | `TableCell colSpan={3|2} className="py-6 text-center text-muted-foreground"` "No bookings in this period" |
| Status label | `capitalize` + `status.replace("_", " ")`; rows sorted by fixed `STATUS_ORDER` (`confirmed`, `completed`, `pending_payment`, `cancelled`) |

**Pattern notes:**
- `app/admin/reports/page.tsx` is a Server Component that reads `?range=` (defaults to `30d`), computes `rangeFrom`/`rangeTo`, and fires 4 real SQL aggregate queries (`getBookingReportSummary`, `getBookingsByService`, `getBookingsByProvider`, `getBookingsByStatus`). The page is wrapped in `<Suspense>` and passed to the client `ReportsWorkspace`.
- Revenue uses `formatCurrency(amount, currency="NPR")` from `lib/format-currency.ts` (symbol map, no hardcoded currency symbols in components).
- Pagination is NOT used here — reports are aggregate counts over a bounded date window, not a row list.
- The 5 stat cards intentionally keep all values `text-foreground` (the `muted` prop is a no-op placeholder for future differentiation); do not introduce new semantic colors except the existing admin `text-green-600`/`destructive` affordances documented elsewhere.

## Cart Page

File: `app/(root)/cart/page.tsx`, `app/(root)/cart/cart-view.tsx`
Last updated: 2026-07-17

| Element | Class / Behavior |
|---------|------------------|
| Page shell | Server component `page.tsx` → `<CartView>` client component |
| Page heading | `mx-auto max-w-7xl px-4 py-8` + `text-2xl font-bold tracking-tight text-foreground md:text-3xl` "Shopping Cart" |
| Loading skeleton | `animate-pulse` blocks: `h-8 w-48` title, 3× `flex gap-4` rows with `h-24 w-24` image + `h-4 w-3/4` + `h-3 w-1/2` lines |
| Empty state | Centered: `ShoppingBagIcon size-16 text-muted-foreground/30` + "Your cart is empty" heading + subtitle + `Button asChild rounded-full` → `/shop` "Continue Shopping" |
| Cart layout | `flex flex-col gap-6 lg:flex-row lg:gap-10` — items (flex-1) + order summary (w-80, sticky) |
| Item count | `text-sm text-muted-foreground` — "{N} items in your cart" |
| Item card | `flex gap-4 rounded-xl border border-border bg-card p-4` |
| Item image | `size-24 shrink-0 overflow-hidden rounded-lg bg-muted` with `next/image fill object-cover` or `ImageIcon size-6 text-muted-foreground/30` fallback |
| Item name | `text-sm font-medium text-foreground hover:underline line-clamp-1` → Link to `/products/{slug}` |
| Item variant | `text-xs text-muted-foreground` (shown when variant exists) |
| Item price | `text-sm font-medium text-foreground` — `₹{price}` + strikethrough `text-xs text-muted-foreground line-through` when salePrice active |
| Quantity stepper | `rounded-md border border-border` with `size-8` buttons (`MinusIcon`/`PlusIcon size-3.5`), `w-8` centered count |
| Line total | `text-sm font-semibold` — `₹{price × quantity}` |
| Remove button | `Trash2Icon size-4` with `hover:text-destructive` transition |
| Order summary | `sticky top-24 rounded-xl border border-border bg-card p-6` with title, subtotal, shipping note, total |
| Summary subtotal | `text-sm` — label `text-muted-foreground`, value `font-medium` |
| Checkout button | `Button w-full rounded-full size="lg" asChild` → `/checkout` "Proceed to Checkout" |
| Continue button | `Button variant="ghost w-full rounded-full" asChild` → `/shop` "Continue Shopping" |

**Pattern notes:**
- Server component page wrapping client `CartView` — follows Next.js App Router pattern.
- Cart data loaded from `useCart()` context (DB-backed for both guests and logged-in users via httpOnly cookie).
- Live pricing computed from `productVariant.salePrice ?? productVariant.price` — no stored price on cart items.
- Quantity limits: min 1 (below deletes), max `stockQuantity` (button disabled at limit).
- Order summary uses `sticky top-24` to stay visible while scrolling long item lists.
- Matches existing cart drawer visual language (same `ShoppingBagIcon`, same `bg-muted` image fallback pattern).

## Confirm Delete Dialog (Admin Reusable)

File: `components/admin/confirm-delete-dialog.tsx`
Last updated: 2026-07-14

| Property | Class / Behavior |
|----------|------------------|
| Component | `"use client"` — `ConfirmDeleteDialog` (named export) |
| Props | `onConfirm: () => void \| Promise<void>`, `itemLabel?: string`, `children: ReactNode` (trigger) |
| Trigger | `DialogTrigger asChild` wraps `children` (usually a ghost icon `Button`) |
| Title | `DialogTitle` — "Delete {itemLabel \|\| "item"}" |
| Description | `DialogDescription` — "Are you sure you want to delete this {itemLabel}? This action cannot be undone." |
| Footer | `DialogFooter` — `Button variant="outline"` "Cancel" (closes) + `Button variant="destructive"` "Delete" (calls `handleConfirm`) |
| Close behavior | `handleConfirm` awaits `onConfirm()` then closes in a `finally` block — dialog stays open until the async handler resolves |

**Pattern notes:**
- The canonical delete-confirmation pattern across all admin editors (category, brand, product, hero section, hot picks, landing sections, providers blackouts, and now bookings).
- `onConfirm` returns `Promise<void>` that resolves only after the async work completes — prevents the dialog from closing prematurely before the server action finishes.
- Because it is `asChild`, the trigger can be any element (icon `Button`, text `Button`, or table row action) — no bespoke delete dialogs should be created.

## Checkout Form (Cart Path)

File: `components/root/checkout-form.tsx`
Last updated: 2026-07-19

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Container              | `form` `noValidate` → `grid gap-8 lg:grid-cols-[1fr_400px]`         |
| Address fields         | `<CheckoutAddressForm form={addressForm} />` — shadcn `<Form>`/`<FormField>` for fullName, phone, email, streetAddress, city, state, pinCode, notes |
| Address form state     | `addressForm = useAddressForm()` (hook in `checkout-address-form.tsx`) — `zodResolver(orderAddressSchema)` |
| Payment mode           | `<RadioGroup>` with two `<label>` cards — Pay on Delivery / eSewa Upfront |
| Radio card             | `rounded-lg border border-border p-4` with `has-[:checked]:border-primary has-[:checked]:bg-primary/5` |
| Order summary          | `sticky top-24 rounded-xl border border-border bg-card p-6`         |
| Place order button     | `Button type="submit" size="lg" className="mt-6 w-full rounded-full"` |
| Button text            | "Place Order" (COD) or "Continue to Payment" (eSewa)                 |
| Submit handler         | `addressForm.handleSubmit(async (values) => { await placeOrder({...}); await clearCart(); router.push(...); })` |

**Pattern notes:**
- Address form uses shared `<CheckoutAddressForm>` (shadcn Form pattern matching `booking-details-form.tsx`). Client-side `orderAddressSchema` validation runs before `placeOrder`; per-field errors render via `<FormMessage>`.
- `cartId` comes from `useCart()` context (exposed Stage 3 hotfix); guarded with a toast if missing.
- On COD success: calls `await clearCart()` from `useCart()` context before `router.push` to immediately empty the client cart state (header badge = 0, drawer empty). Server `clearCart()` is a no-op delete (DB already cleared in transaction). Real eSewa redirect uses `<EsewaRedirect>` (full page load → `CartProvider` remounts → shows empty).
- Cart items loaded from `useCart()` context; empty state with "Continue Shopping" link.
- Guest users reach this form via the checkout page when no session exists (cart path requires auth).

## Buy Now Checkout Form

File: `components/root/buy-now-checkout-form.tsx`
Last updated: 2026-07-19

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Container              | `form` `noValidate` → `grid gap-8 lg:grid-cols-[1fr_400px]`         |
| Address fields         | `<CheckoutAddressForm form={addressForm} />` — same shadcn Form pattern as cart path |
| Address form state     | `addressForm = useAddressForm()` — `zodResolver(orderAddressSchema)` |
| Payment mode           | `<RadioGroup>` with two cards — same pattern as CheckoutForm          |
| Order summary          | `sticky top-24 rounded-xl border border-border bg-card p-6` with product thumbnail |
| Product thumbnail      | `relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted` with `Image` fill |
| Button text            | "Place Order" (COD) or "Continue to Payment" (eSewa)                 |
| Submit handler         | `addressForm.handleSubmit(async (values) => placeOrder({ mode: "buy-now", productId, variantId, quantity, shippingAddress: values, paymentMode }))` → eSewa redirect or confirmation page |

**Pattern notes:**
- Server-revalidated item: `<BuyNowSummary>` fetches product/variant from DB, then renders this client component with resolved props (price, stock, image).
- Never touches the cart — `mode: "buy-now"` in `placeOrder()`.
- Same `<EsewaRedirect>` component for eSewa payment initiation.
- Same `<CheckoutAddressForm>` / `useAddressForm()` client-side validation as cart path.

## Checkout Address Form (Shared)

File: `components/root/checkout-address-form.tsx`
Last updated: 2026-07-19

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Component              | `"use client"` — `CheckoutAddressForm` (named export) + `useAddressForm` (hook) |
| Hook `useAddressForm`  | `useForm<OrderAddressInput>({ resolver: zodResolver(orderAddressSchema), defaultValues: {...} })` — shared schema with server |
| Props                  | `form: ReturnType<typeof useAddressForm>`, `disabled?: boolean`      |
| Fields                 | `<FormField>` for: fullName, phone, email, streetAddress, city, state, pinCode, notes |
| Per-field error        | `<FormMessage />` renders Zod message (e.g. "Full name is required") |
| Layout                 | `space-y-4` with `grid gap-4 sm:grid-cols-2` (name/phone) and `sm:grid-cols-3` (city/state/pinCode) |
| Background             | None (transparent — inherits from parent card/panel)                 |
| Border                 | None (fields own border via `<Input>`/`bg-secondary` from Form baseline) |
| Border radius          | Inherits from `<Input>` (default input radius)                       |
| Text — heading         | `text-lg font-semibold text-foreground`                              |
| Text — label           | `FormLabel` → `text-foreground` (destructive color on error)         |
| Text — muted           | `text-muted-foreground` (optional field hints)                       |
| Spacing                | `space-y-4` (section), `space-y-2` (FormItem), `gap-4` (grids)       |
| Hover state            | None on the form itself; inputs use `focus-visible:ring-2` per shadcn baseline |
| Shadow                 | None                                                                 |
| Accent usage           | `text-destructive` for `<FormMessage>` errors only                   |

**Pattern notes:**
- `orderAddressSchema` (`validation/orders.ts`) is the single source of truth — used both client-side (via `zodResolver`) and server-side (`placeOrderSchema.shippingAddress`).
- `email` field is optional in the schema (address contact); order identity for guests is a separate server-only concern (`guestName`/`guestEmail`/`guestPhone`).
- Mirrors `booking-details-form.tsx` Form conventions: `<Form>` = `<FormProvider>`, field-level `<FormField>` rendering.
- Uses **design-system tokens only** — no hardcoded hex values. Heading/label use `text-foreground`, muted hints use `text-muted-foreground`, errors use `text-destructive`.
- Two-column (`sm:grid-cols-2`) for name/phone, three-column (`sm:grid-cols-3`) for city/state/pinCode — matches the form grid pattern used project-wide.

## Esewa Redirect (Shared)

File: `components/root/esewa-redirect.tsx`
Last updated: 2026-07-18

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Component              | `"use client"` — `EsewaRedirect` (named export)                      |
| Props                  | `action: string` (gateway URL), `postData: Record<string, string>`   |
| Behavior               | Renders hidden `<form method="POST" action={action}>` with hidden inputs for each postData entry |
| Auto-submit            | `useEffect(() => formRef.current?.submit(), [])` — submits on mount   |

**Pattern notes:**
- Shared between cart checkout and buy-now checkout for eSewa payment initiation.
- When `placeOrder()` returns `redirectUrl` + `postData`, the parent component sets state to render `<EsewaRedirect>`.
- In simulated mode (no eSewa credentials), `redirectUrl` points to local `/orders/payment/[transactionRef]` page.

## Simulated Order Payment Page

File: `app/(root)/orders/payment/[transactionRef]/page.tsx`
Last updated: 2026-07-19

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Container              | `mx-auto max-w-xl px-4 py-8`                                        |
| Title                  | `text-2xl font-semibold tracking-tight text-foreground text-center`  |
| Card                   | `<Card>` → `<CardContent className="p-5">` wrapping `<OrderSimulatedPaymentForm>` |
| Payment form buttons   | "Pay {currency} {amount}" primary + "Cancel" outline — both call `handleEsewaOrderCallback` |
| Redirect on success    | `/orders/{orderId}/confirmation` (after `await clearCart()`)          |
| Redirect on failure    | `/orders/{orderId}/confirmation?status=failed` (cart NOT cleared)    |

**Pattern notes:**
- Mirrors `consult-vet/payment/[transactionRef]/page.tsx` pattern exactly.
- Only shown when eSewa credentials are not configured (simulated mode).
- `OrderSimulatedPaymentForm` calls `handleEsewaOrderCallback` server action directly (no HTTP callback).
- On success: calls `await clearCart()` from `useCart()` context before `router.push` — immediately empties client cart state. Failure (`CANCELED`): does NOT call `clearCart()`, cart stays intact in both DB and UI.
- Real eSewa flow (not simulated) uses top-level redirect → full page load → `CartProvider` remounts → `getCart()` returns empty — no explicit reset needed.

## Order Confirmation Page (Relaxed)

File: `app/(root)/orders/[id]/confirmation/page.tsx`
Last updated: 2026-07-20

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Container              | `mx-auto max-w-7xl px-4 py-12`                                      |
| Auth gate              | Relaxed: guest orders (userId=null) viewable without login; logged-in users must match `order.userId` |
| Layout                 | Single `<OrderDetailView />` (two-column layout lives inside the shared component) + `<CartClearOnOrderReturn>` |
| Error state            | `max-w-lg` centered wrapper: XCircle icon + "Payment Not Completed" + "Try Again" + "Continue Shopping" → `/shop` |
| Pending state          | `max-w-lg` centered wrapper: Loader2 spinner + "Waiting for Payment Confirmation" + "Refresh Status" + "Continue Shopping" → `/shop` |

**Pattern notes:**
- `OrderDetailView` now owns the full two-column layout (header + items/address left + stepper/summary/sidebar right). The confirmation page just renders `<OrderDetailView />` directly — no separate grid wrapper or aside.
- Error/pending states use `max-w-lg` inner wrapper so they stay centered and compact within the wider container.
- `CartClearOnOrderReturn` runs after successful order display.

## Saved Addresses — Account Page

File: `app/user/account/page.tsx` + `components/user/addresses-section.tsx`
Last updated: 2026-07-19

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Page heading           | `text-2xl font-bold tracking-tight text-foreground`                  |
| Section heading        | `<MapPinIcon>` + `text-lg font-semibold text-foreground`             |
| Add button             | `<Button size="sm">` with `<PlusIcon>`                              |
| Address card           | `<Card>` with `border-primary` when default, `<CardContent className="pt-4">` |
| Default badge          | `<StarIcon>` + `text-xs font-medium text-primary`                   |
| Action buttons         | Star (default), Edit, Trash2 (destructive) — all `variant="ghost" size="sm" className="size-8 p-0"` |
| Empty state            | Dashed border, `<MapPinIcon>` muted, "No saved addresses yet."      |
| Form dialog            | `<Card>` → `<CardContent className="pt-6">` wrapping `<DynamicAddressForm>` |
| Delete confirmation    | `<ConfirmDialog>` with controlled `open`/`onOpenChange`             |

**Pattern notes:**
- `children` prop on `ConfirmDialog` made optional — controlled mode (no trigger element) used here.
- Form uses `useDynamicAddressForm()` hook with field-set config from `lib/addresses/field-sets.ts`.
- `label` field is a separate optional input (not part of the address fields validated by the address Zod schema).

## Saved Addresses — Checkout Picker

File: `components/shared/address-picker.tsx`
Last updated: 2026-07-19

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Container              | `space-y-3`                                                          |
| Section heading        | `<MapPinIcon size-4>` + `text-sm font-medium text-foreground`        |
| Address radio item     | `<label>` with `has-[:checked]:border-primary has-[:checked]:bg-primary/5`, `<RadioGroupItem>` |
| New address radio      | Dashed border variant, `<PlusIcon>` + "Use a new address"           |
| Save toggle            | `<Switch size="sm">` + "Save this address for next time" (only for logged-in users with a saved address selected) |
| Loading state          | "Loading saved addresses..." muted text                             |
| Empty state            | "No saved addresses yet." muted text                                |

**Pattern notes:**
- Only renders for logged-in users (`isLoggedIn` prop). Returns `null` for guests.
- Auto-selects default address on mount, populates the form via `form.setValue()`.
- Uses `useEffect` with fetch-on-mount pattern (one-shot, guarded by `isLoggedIn`).
- `onSelectAddress` callback populates the address form fields in the parent checkout form.

## Dynamic Address Form

File: `components/shared/address-form.tsx`
Last updated: 2026-07-19

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Form                   | `<Form>` → `<FormField>`/`<FormItem>`/`<FormLabel>`/`<FormControl>`/`<FormMessage>` per field |
| Label input            | Optional "Label (optional)" — `<Input>` for "Home, Office, etc."    |
| Text fields            | `<Input type="text">` with field label as placeholder                |
| Email fields           | `<Input type="email">`                                              |
| Textarea fields        | `<Textarea rows={2}>`                                               |
| Save toggle            | `<Switch size="sm">` + "Save this address for next time" (optional) |

**Pattern notes:**
- Schema generated from `generateAddressSchema(getActiveFieldSet())` — extended with `label` via `.extend()`.
- `extractAddressFields()` separates `label` from validated address fields.
- `ControllerRenderProps` passed to `renderField()` — field is spread onto `<Input>`/`<Textarea>` for proper react-hook-form binding.
- Used by both the account page and the checkout forms.

## Order Tracking — Lookup Form

File: `components/root/order-track-form.tsx`
Last updated: 2026-07-19

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Form                   | `<form onSubmit={handleSubmit}>` with two fields + submit button    |
| Order Number input     | `<Input required>` with "e.g. WC-260719-ABCD" placeholder          |
| Email input            | `<Input type="email" required>` with "you@example.com" placeholder  |
| Submit button          | `<Button type="submit" disabled={isPending}>` — "Searching…" / "Track my order" |
| Error handling         | Toast via `sonner` — rate limit gets `duration: 8000`; generic failure gets default |
| Success behavior       | Redirects to `/track-delivery/[orderNumber]?email=...`               |

**Pattern notes:**
- Mirrors `components/root/booking-find-form.tsx` pattern exactly (dual state fields, startTransition, router.push on success).
- Client component (`"use client"`).
- No direct error display — errors shown via toast only.

## Order Tracking — Lookup Page

File: `app/(root)/track-delivery/page.tsx`
Last updated: 2026-07-19

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Page layout            | `mx-auto max-w-md px-4 py-8`, centered                              |
| Header icon            | `<TruckIcon>` in `bg-primary/10` circle (matches header truck icon)  |
| Title                  | "Track your order"                                                   |
| Subtitle               | "Enter your order number and email to view your order status."       |
| Card                   | `<Card>` → `<CardContent className="p-5">`                          |
| Auth hint              | `<Suspense>` → `<AuthCondition>`: shows "View my orders" link if logged in |

## Order Tracking — Detail Page

File: `app/(root)/track-delivery/[orderNumber]/page.tsx`
Last updated: 2026-07-20

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Layout                 | `mx-auto max-w-7xl px-4 py-12` (widened from `max-w-2xl` to match confirmation page) |
| Auth gate              | Re-runs `findOrderByNumberAndEmail` server-side with `?email=` param |
| Rate limiting          | Dual `checkRateLimitDb` keys (email + IP), 5/60s                     |
| Failure                | Generic "No order found matching those details." + "Try again" link  |
| Success                | `<OrderDetailView order={...}>` (two-column layout) + "Continue Shopping" + "Track another order" buttons |
| Fallback               | `<Suspense>` with pulse skeleton                                     |

**Pattern notes:**
- Renders the same `OrderDetailView` as confirmation page — two-column layout with sidebar (stepper + summary + "What's next?" CTAs).
- "Continue Shopping" → `/`, "Track another order" → `/track-delivery` (bottom buttons remain below the view).

## Order Detail View

File: `components/root/order-detail-view.tsx`
Last updated: 2026-07-20

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Root element           | Single `<div className="flex flex-col gap-8">` (not a fragment — fixed grid auto-placement bug) |
| Status header          | Full-width centered: icon + heading + order number + placed date     |
| Status icons           | `CheckCircleIcon` (confirmed/shipped/completed), `XCircleIcon` (cancelled), `Loader2Icon` (pending, animated) |
| Status heading         | `ORDER_STATUS_LABELS` map: pending_payment→"Awaiting Payment", confirmed→"Order Confirmed", shipped→"Shipped", cancelled→"Cancelled", completed→"Completed" |
| Two-column grid        | `lg:grid-cols-[1fr_360px] items-start`, collapses to single column below `lg` |
| Left column            | `space-y-6`: Order Items, Shipping Address, Tracking Details (when present), Refund note (when present) |
| Right sidebar card     | `lg:sticky lg:top-24 h-fit rounded-xl border border-border bg-card p-6 space-y-5` |
| Sidebar — stepper      | 4 stages: Placed → Confirmed → Shipped → Completed. Cancelled renders separate red panel. |
| Sidebar — refresh btn  | "Refresh Status" → confirmation page (only when pending_payment)      |
| Sidebar — summary      | Subtotal / Shipping / Total / Payment badge, separated by `<Separator>` |
| Sidebar — what's next  | "What's next?" heading + helper text + "Continue Shopping" → `/shop` + "View My Orders" → `/user/orders` |
| Items section          | Snapshot `productName`, `variantName`, qty, `formatCurrency(totalPrice, "INR")` |
| Total                  | `formatCurrency(totalAmount, "INR")`                                |
| Payment badge          | `upfront`→"Paid online (eSewa)", `pay_on_delivery`→"Pay on delivery" |
| Shipping address       | Snapshot `whitespace-pre-line` text                                  |
| Refund note            | `ORDER_REFUND_LABELS` when `refundStatus !== "not_applicable"`: safe sentences for pending_manual/processed/failed |

**Pattern notes:**
- Reused by both `/track-delivery/[orderNumber]` (public, email-gated) and `/orders/[id]/confirmation` (post-checkout + My Orders). Both get the identical two-column layout.
- Sidebar card styling matches checkout Order Summary card (`rounded-xl border border-border bg-card p-6`, `sticky top-24`).
- Single root `<div>` (not a fragment) ensures parent CSS grids cannot auto-place internal elements as individual grid items — this was the root cause of the previous layout bug.
- Snapshot data only — `orderItem.productName/variantName/unitPrice/totalPrice` + `order.shippingAddress`.
