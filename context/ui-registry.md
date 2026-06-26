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
Last updated: 2026-06-24

| Property         | Class                                                                 |
| ---------------- | --------------------------------------------------------------------- |
| Background       | `bg-primary` (full header), `bg-primary-foreground/5` (nav zone)     |
| Border           | `border-t border-primary-foreground/20` (nav zone separator)         |
| Border radius    | `rounded-md` (nav items), `rounded-full` (active indicator dot)      |
| Text — primary   | `text-primary-foreground` (headings, active links)                   |
| Text — secondary | `text-primary-foreground/80` (inactive nav links)                    |
| Text — muted     | `text-primary-foreground/60` (search placeholder, secondary icons)   |
| Spacing          | `px-4` container, `py-2.5` top row, `gap-4` / `md:gap-6`            |
| Hover state      | `hover:bg-white/10 hover:text-primary-foreground` (nav items)        |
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
Last updated: 2026-06-24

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

## Header — Search Bar

File: `components/root/search-bar.tsx`
Last updated: 2026-06-24

| Property         | Class                                                                 |
| ---------------- | --------------------------------------------------------------------- |
| Background       | `bg-white/10` (input), `focus-within:bg-white/20`                     |
| Border           | `border border-white/20`, `focus-within:border-white/40`              |
| Border radius    | `rounded-full`                                                        |
| Text — primary   | `text-primary-foreground` (input text)                                |
| Text — muted     | `placeholder:text-primary-foreground/50` (placeholder)                |
| Icon color       | `text-primary-foreground/60` (search icon)                            |
| Ring             | `ring-1 ring-white/10`, `focus-within:ring-white/30`                  |
| Shadow           | `shadow-lg` (dropdown)                                                |
| Dropdown bg      | `bg-background` with `border-border`                                  |

**Pattern notes:**
- Search input sits inside a rounded pill container with white/primary ghost styling.
- Dropdown results use the standard light theme (`bg-background`, `text-foreground`, `hover:bg-muted/50`).
- Empty state uses `text-muted-foreground` with a muted search icon.
- Recent searches get a `ClockIcon`, trending get a `TrendingUpIcon` in `text-primary/40`.

## Hero Carousel

File: `components/root/hero-carousel.tsx`
Last updated: 2026-06-24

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
- Auto-play at 5s with mouse hover pause.
- Arrow buttons visible only on hover on desktop; hidden on mobile (touch users rely on swipe).
- Two `fill` images per slide — mobile variant (`<lg`) shown responsively via `lg:hidden`, desktop variant (`lg+`) via `hidden lg:block`.
- Slide is a plain image wrapped in `<Link>` — no overlay, no text content.
- First slide uses `priority={true}` for immediate LCP.
- Slides data typed as `HeroSlide { imageDesktop, imageMobile, href }` for future CMS integration.

---

## Login Page (Auth Card)

File: `app/(auth)/login/page.tsx`
Last updated: 2026-06-26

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

## Header â€” User Avatar Dropdown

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
| Logout action          | Calls `authClient.signOut()` then routes to `/login`                               |
| Interaction model      | Hover opens on desktop, click also opens via dropdown trigger                      |

**Pattern notes:**
- The avatar replaces the standalone login button only when a session exists.
- The dropdown is controlled so it can stay open while the pointer moves from the avatar into the menu.
- Logout reuses the existing Better Auth client pattern already used in the admin sidebar.

---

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
Last updated: 2026-06-25

| Property         | Value                                          |
| ---------------- | ---------------------------------------------- |
| Matcher          | `/admin/:path*`, `/user/:path*`                |
| Auth check       | `auth.api.getSession()` with request headers   |
| Role check       | `session.user.role` via type assertion          |
| Unauthenticated  | Redirect to `/login`                           |
| Wrong role       | Admin on `/user/*` → redirect to `/admin`      |
| Wrong role       | User on `/admin/*` → redirect to `/user`       |

**Pattern notes:**
- Named export `proxy(request: NextRequest)` is the Next.js 16 convention (replaces deprecated `middleware`).
- The `config.matcher` array defines which routes trigger the proxy.
- Session retrieval uses `await headers()` to pass the correct request context to Better Auth.
- Role is extracted with a type assertion `(session.user as { role?: string }).role` since Better Auth types don't reflect our custom `role` column.
- All other routes pass through with `NextResponse.next()`.
