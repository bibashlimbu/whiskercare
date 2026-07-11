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

File: `components/root/header.tsx`
Last updated: 2026-07-04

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
- Nav items are now built dynamically from DB categories via `getCategoryTree()` — no static `nav-items` import or icon map.
- Leaf subcategories render an "All {name}" fallback link when they have no grandchildren.
- The Wishlist action link is rendered via `WishlistBadgeButton` (not the generic `actionLinks` mapping) — shows a live item count badge matching the cart badge pattern; SSR-safe via `useSyncExternalStore`.

## Header — Mega-Menu Dropdown

File: `components/root/header.tsx`
Last updated: 2026-06-24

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
- Featured card area uses `bg-muted/30` with `text-foreground`/`text-muted-foreground` and a `text-primary` accent call-to-action.
- Link groups have uppercase column titles: `text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground`.
- NEW badges use `Badge variant="secondary"` with `rounded-full px-1.5 text-[9px]`.

## Header — Mobile Nav

File: `components/root/mobile-nav.tsx`
Last updated: 2026-06-28

| Property         | Class                                             |
| ---------------- | ------------------------------------------------- |
| Background       | `bg-background` (sheet)                           |
| Border           | `border-b border-border` (item dividers)          |
| Border radius    | `rounded-lg` (icon containers), `rounded-md` (links) |
| Text — primary   | `text-foreground` (item labels), `text-primary` (featured) |
| Text — secondary | `text-foreground/80` (default link text)          |
| Text — muted     | `text-muted-foreground` (column headings, descriptions) |
| Spacing          | `px-4` items, `py-3.5` link rows                  |
| Hover state      | `hover:bg-muted/50 hover:text-foreground` (links) |
| Icon containers  | `bg-primary/10` with `text-primary` icons         |

**Pattern notes:**
- Section headers for dropdown columns inside the sheet use `text-[11px] font-semibold uppercase tracking-wider text-muted-foreground`.
- Featured items use a `bg-primary/5` card with `hover:bg-primary/10`.
- Chevron icons are `text-muted-foreground/30` to `text-muted-foreground/40`.
- Each nav item section is separated by `border-b border-border`.
- Nav items built dynamically from `getCategoryTree()` via the same `buildNavItems()` function used by `header.tsx`. All dropdown links route to `/shop?category=<slug>` for category-filtered shop results.
- Leaf subcategories get an "All {name}" fallback link so every subcategory appears in the mobile nav.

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
Last updated: 2026-06-26

| Property               | Class / Behavior                                                                 |
| ---------------------- | --------------------------------------------------------------------------------- |
| Trigger                | `DropdownMenuTrigger asChild` wrapping the avatar button                          |
| Avatar size            | `size-7` with `border-2 border-primary`                                           |
| Avatar image           | `AvatarImage` for user photo, `AvatarFallback` with `UserIcon`                    |
| Menu width             | `w-64`                                                                            |
| Menu background        | `bg-background` with `border-border` and `shadow-lg`                              |
| Menu text              | `text-foreground` primary, `text-muted-foreground` secondary                      |
| Hover/open behavior     | Controlled `open` state with pointer enter/leave and focus/blur support          |
| Menu sections          | User identity block, action group, separator, logout action                       |
| Menu items             | `Manage Account`, `My Orders`, `My Wishlist`, `My Reviews`                        |
| Logout action          | Calls `authClient.signOut()` then routes to `/` (home page)                        |
| Interaction model      | Hover opens on desktop, click also opens via dropdown trigger                      |

**Pattern notes:**
- The avatar replaces the standalone login button only when a session exists.
- The dropdown is controlled so it can stay open while the pointer moves from the avatar into the menu.
- Logout reuses the existing Better Auth client pattern already used in the admin sidebar.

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
Last updated: 2026-06-29

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Page layout            | `flex flex-col gap-6` (same as hero section workspace)               |
| Page header            | `h1 text-2xl font-semibold tracking-tight text-foreground` + `text-sm text-muted-foreground` |
| Header actions         | `Button` with `PlusIcon` — "Add category"                            |
| Split grid             | `xl:grid-cols-[380px_minmax(0,1fr)] gap-6` (matches hero section)   |
| Left panel             | `Card` with tree + summary stats footer                              |
| Right panel            | `CategoryEditorPanel` when selected, empty state card otherwise      |
| Summary stats          | `grid grid-cols-2 gap-3` — Active / Total counts                    |
| Create dialog          | `DialogContent` with name, slug, description, active toggle fields  |
| State management       | `useState` for selectedCategory + draft, `useTransition` for saving |
| Empty state (right)    | "No category selected" prompt inside a Card                          |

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
Last updated: 2026-06-28

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Page layout            | `flex flex-col gap-6` (matches admin workspace pattern)              |
| Page header            | `h1 text-2xl font-semibold tracking-tight text-foreground` + `text-sm text-muted-foreground` |
| Header actions         | `Button` with `PlusIcon` — "Add brand"                              |
| Split grid             | `xl:grid-cols-[380px_minmax(0,1fr)] gap-6` (matches hero/category) |
| Left panel             | `Card` with flat list, search, active count                         |
| List row               | `rounded-lg border px-3 py-2.5` with `hover:bg-muted/30`           |
| List row selected      | `border-primary/50 bg-muted/50`                                     |
| List row text          | `text-sm font-medium` (name), `text-[11px] text-muted-foreground/60` (slug) |
| Right panel            | `BrandEditorPanel` when selected, empty state card otherwise        |
| Create dialog          | `DialogContent` with name, slug, description, active toggle fields  |
| State management       | `useState` for selectedBrand + draft, `useTransition` for saving    |
| Empty state (right)    | "No brand selected" prompt inside a Card                            |
| Active indicator       | `CircleCheckIcon size-3.5 text-primary` / `CircleXIcon size-3.5 text-muted-foreground/40` |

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

## Admin Hot Picks Workspace — Paginated Curated Table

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
Last updated: 2026-07-04

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Variant buttons        | `rounded-lg border px-4 py-2 text-sm` with `border-primary bg-primary/10 font-medium text-primary` for selected |
| Quantity stepper       | `rounded-lg border border-border` with `size-10` buttons and `MinusIcon`/`PlusIcon` |
| Add to cart button     | `Button size="lg" rounded-full flex-1` with `ShoppingBagIcon` and total price |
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
- Variant selection sets state locally; add-to-cart writes to localStorage (`cart` key) and dispatches `cart-updated` event.
- Quantity cannot exceed `stockQuantity` when stock is tracked.
- Cart data is merged on login via the cart provider (`CartProvider`).

## Cart Context (Provider)

File: `components/root/cart-context.tsx`
Last updated: 2026-06-29

| Property               | Behavior                                                             |
| ---------------------- | -------------------------------------------------------------------- |
| Guest mode             | Reads/writes `localStorage("cart")` — stores `{ productId, variantId, quantity }[]` |
| Logged-in mode         | Reads/writes DB via `actions/cart.ts` — `getDbCart`, `addToDbCart`, etc. |
| Login merge            | On first login detection, calls `syncGuestCartWithDb()` then clears localStorage |
| Events                 | Listens for `window "cart-updated"` custom event (for direct localStorage writes) |
| Exposed values         | `items: CartItemDisplay[]`, `count: number`, `subtotal: number`, `isLoading: boolean` |
| Exposed actions        | `addItem`, `updateQuantity`, `removeItem`, `clearCart`                |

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
| Container              | `mt-16` with `text-2xl font-bold tracking-tight` heading "Customer Reviews" |
| Average rating badge   | `inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-sm font-medium` |
| Star icons             | `size-4` `StarIcon` — filled (`text-yellow-500`) vs unfilled (`text-muted-foreground/30`) |
| Review card            | `rounded-xl border p-5` with avatar, name, date, rating, title, body |
| Avatar                 | `size-10 rounded-full bg-muted flex items-center justify-center text-sm font-medium` (initials) |
| Review title           | `font-semibold`                                                      |
| Review body            | `text-muted-foreground text-sm leading-relaxed`                     |
| Review date            | `text-xs text-muted-foreground/60` — formatted as "MMMM d, yyyy" |

**Pattern notes:**
- Server component — no client interactivity, no DB tables, no auth dependency.
- Data is hardcoded mock data (3 dummy reviews) for UI scaffolding.
- Star rating uses a `StarIcon` loop: filled for each point of rating, unfilled for the remainder (out of 5).
- The average rating is displayed alongside a count badge like "4.3 (3 reviews)".
- Positioned below the accordion section and related products on the product detail page.

## Admin Product Workspace

File: `components/admin/products/product-workspace.tsx`
Last updated: 2026-07-04

| Property               | Class / Behavior                                                     |
| ---------------------- | -------------------------------------------------------------------- |
| Page layout            | `flex flex-col gap-6` (matches admin workspace pattern)              |
| Split grid             | `xl:grid-cols-[380px_minmax(0,1fr)] gap-6`                          |
| Left panel             | `Card` with flat product list, search input, status badges           |
| Product row            | `rounded-lg border px-3 py-2.5` with `hover:bg-muted/30`            |
| Product row selected   | `border-primary/50 bg-muted/50`                                     |
| List row text          | `text-sm font-medium` (name), `text-[11px] text-muted-foreground/60` (slug) |
| Status badges          | `Badge variant="outline"` — green for active, muted for inactive     |
| Right panel            | `ProductEditorPanel` when selected, empty state card otherwise       |
| Create dialog          | `DialogContent` with name, slug, brand select, category checkboxes   |
| State management       | `useState` for selectedProduct + draft, `useTransition` for saving   |
| Empty state (right)    | "Select a product to edit" prompt inside a Card                      |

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

**Pattern notes:**
- Pure presentational — no router, search params, or URL logic inside. The caller supplies `onPageChange` (usually a `goToPage` function that calls `router.push(...)`). This makes it usable with any page state management (URL search params, local `useState`, or server actions).
- The 5-window algorithm preserves the exact pre-refactor UX: shows at most 5 numbered buttons, no ellipsis. For large page counts the window slides to stay centered on the current page, capping at the start or end when near boundaries.
- Can be dropped into any list UI where `page` and `totalPages` are computed — future features just need to pass the three props.
