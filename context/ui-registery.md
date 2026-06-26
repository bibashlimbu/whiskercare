# UI Registry

## Baseline — Established 2026-06-24

| Property | Correct class |
|----------|--------------|
| Background (surface) | `bg-background` |
| Background (popover) | `bg-popover` |
| Background (muted) | `bg-muted/30` / `bg-muted/40` |
| Border | `border` / `border-border` / `border-border/60` / `border-border/20` |
| Radius (default) | `rounded-lg` |
| Radius (xl) | `rounded-xl` |
| Radius (full) | `rounded-full` |
| Text — primary | `text-foreground` |
| Text — secondary | `text-foreground/80` / `text-foreground/70` |
| Text — muted | `text-muted-foreground` |
| Interactive hover (muted) | `hover:bg-muted hover:text-foreground` |
| Interactive hover (brand) | `hover:bg-primary/5 hover:text-foreground` |
| Interactive hover (primary bg) | `hover:bg-primary-foreground/10 hover:text-primary-foreground` |
| Interactive focus | `focus-visible:ring-3 focus-visible:ring-ring/50` |
| Shadow (card) | `shadow-sm` |
| Shadow (dropdown) | `shadow-lg` |

---

### Header (Primary Background)

File: `components/root/header.tsx`
Last updated: 2026-06-24

| Property | Class |
|----------|-------|
| Background | `bg-primary text-primary-foreground` |
| Accent bar | `h-1 bg-primary-foreground/20` |
| Shadow | `shadow-sm` |
| Nav bar zone | `bg-primary-foreground/5 border-t border-primary-foreground/20` |
| Logo + brand | `flex items-center gap-2.5`, logo `size-9 md:size-10`, brand `font-heading text-base md:text-lg font-bold tracking-tight` |
| Nav trigger text | `text-sm font-medium text-primary-foreground/80 hover:bg-white/10 hover:text-primary-foreground focus:bg-white/10 focus:text-primary-foreground data-open:bg-white/10 data-open:text-primary-foreground data-popup-open:bg-white/10 data-popup-open:text-primary-foreground data-[state=open]:bg-white/10 data-[state=open]:text-primary-foreground` |
| Nav trigger icon | `size-4` with `text-primary-foreground/60` |
| Active indicator | `after:absolute after:bottom-0 after:left-2 after:right-2 after:h-0.5 after:bg-primary-foreground after:rounded-full` |
| Cart button | `Button variant="ghost" size="lg"` (relative positioning for badge) |
| Cart badge | `Badge variant="default" rounded-full size-4.5 p-0 text-[9px] font-bold absolute -top-1.5 -right-1.5` |
| Action icons | `Button variant="ghost" size="icon" text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground` |
| Mega-menu background | `bg-background` |
| Mega-menu link hover | `hover:bg-primary-foreground/10 hover:text-primary-foreground` |
| Mega-menu column divider | `w-px bg-primary-foreground/20` |
| Mega-menu featured card | `bg-primary-foreground/10` with `text-primary-foreground` |
| NEW badge | `Badge variant="secondary" h-4 rounded-full px-1.5 text-[9px] font-bold` |
| Spacing (top bar) | `px-4 py-2.5 md:gap-6 md:py-3` |
| Max width | `max-w-7xl` |
| Position | `sticky top-0 z-50` |

**Pattern notes:**
- Full primary color background with white/primary-foreground text throughout
- Accent bar uses `primary-foreground/20` for subtle contrast
- Nav bar zone uses `primary-foreground/5` with subtle border
- Cart button uses ghost variant to match the visual style of other action buttons
- Mega-menu dropdowns revert to `bg-background` for content readability
- Icons in header use `text-primary-foreground/60` for visibility
- Active pages show a thin `primary-foreground` bar below the trigger
- NavigationMenu uses `viewport={false}` to align each dropdown content box directly below its respective trigger instead of a shared global viewport
- Category icons in mega-menu and mobile nav use `bg-primary/10` with `text-primary`

---

### SearchBar (Primary Background Context)

File: `components/root/search-bar.tsx`
Last updated: 2026-06-24

| Property | Class |
|----------|-------|
| Container | `relative w-full max-w-xl` |
| Input wrapper | `flex items-center rounded-full border border-white/20 bg-white/10 ring-1 ring-white/10 focus-within:border-white/40 focus-within:bg-white/20 focus-within:ring-white/30 transition-all duration-200` |
| Input text | `text-sm text-primary-foreground placeholder:text-primary-foreground/50 outline-none border-none focus:outline-none focus:ring-0` (using cmdk CommandPrimitive.Input directly) |
| Icon color | `text-primary-foreground/60` |
| Dropdown background | `bg-background` (reverts to light mode) |
| Dropdown border | `border-border` |
| Max height | `max-h-96` |
| Last updated | 2026-06-25 |

**Pattern notes:**
- Uses `rounded-full` for pill-shaped input
- Background is transparent/white-tinted to blend with primary header
- Focus state uses white/20 tint for visibility
- Clear button is `rounded-full` with `text-primary-foreground/50`
- Directly uses `CommandPrimitive.Input` to prevent nesting search boxes inside the search bar container
- Dropdown content reverts to `bg-background` for contrast

---

### MobileNav (Primary Background Context)

File: `components/root/mobile-nav.tsx`
Last updated: 2026-06-24

| Property | Class |
|----------|-------|
| Width | `w-80` |
| Background | `bg-background` |
| Border | `border-primary-foreground/20` |
| Brand area | `px-4 py-4 border-border` |
| Category icon container | `rounded-lg bg-primary/10` with `text-primary` |
| Featured card | `bg-primary/5` with `text-primary-foreground` |
| Link hover | `hover:bg-muted/50 hover:text-foreground` |
| NEW badge | `Badge variant="default" h-4 rounded-full px-1.5 text-[8px] font-bold` |

**Pattern notes:**
- Sheet content uses `bg-background` to contrast with primary header
- Category icons use `bg-primary/10` + `text-primary` for brand consistency
- Featured cards use `bg-primary/5` within the light background context
- Links use standard `hover:bg-muted/50` since background is light

---

### Navigation mega-menu

**Pattern notes:**
- Featured section: `w-56`, `bg-primary-foreground/10` within primary context, icon in `bg-primary/10` circle
- Columns: `min-w-44 px-5 py-4` with `w-px bg-primary-foreground/20` dividers
- Column title: `text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground`
- Column links: `rounded-md px-2 py-1.5 text-sm text-foreground/70 hover:bg-primary-foreground/10`
- Chevron: `size-3 text-muted-foreground/40` with `opacity-0 group-hover/link:opacity-100`
- NEW badge: `Badge variant="secondary"` for visibility against both primary and light backgrounds