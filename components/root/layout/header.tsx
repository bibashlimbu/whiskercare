"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession } from "@/lib/auth-client"
import {
  UserIcon,
  ChevronRightIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuContent,
  NavigationMenuTrigger,
  NavigationMenuLink,
} from "@/components/ui/navigation-menu"
import { NavigationMenu as NavigationMenuPrimitive } from "radix-ui"
import { SearchBar } from "../search-bar"
import { CartDrawerTrigger } from "../cart-drawer"
import { WishlistBadgeButton } from "../wishlist-badge-button"
import { MobileNav } from "./mobile-nav"
import Logo from "@/components/logo"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { actionLinks } from "@/constants"
import { authClient } from "@/lib/auth-client"
import { useRouter } from "next/navigation"
import type { CategoryNode } from "@/db/query/category"
import { buildNavItems, type NavItem } from "@/lib/navigation-data"

const MAX_NAV_DROPDOWN_COLUMNS = 6

function NavLinkItem({ item }: { item: NavItem }) {
  const pathname = usePathname()
  const isActive = pathname === item.href || pathname.startsWith(item.href + "/")

  if (!item.columns) {
    return (
      <NavigationMenuItem>
        <NavigationMenuPrimitive.Link asChild active={isActive}>
          <Link
            href={item.href}
            className={`relative inline-flex h-10 items-center justify-center rounded-md px-3 text-sm font-medium transition-colors ${isActive
              ? "text-primary-foreground after:absolute after:bottom-0 after:left-2 after:right-2 after:h-0.5 after:bg-primary-foreground after:rounded-full"
              : "text-primary-foreground/80 hover:bg-white/10 hover:text-primary-foreground"
              }`}
          >
            {item.label}
          </Link>
        </NavigationMenuPrimitive.Link>
      </NavigationMenuItem>
    )
  }

  return (
    <NavigationMenuItem>
      <NavigationMenuTrigger
        variant="header"
        className={`relative h-10 rounded-md px-3 text-sm font-medium transition-colors ${isActive
          ? "text-primary-foreground after:absolute after:bottom-0 after:left-2 after:right-2 after:h-0.5 after:bg-primary-foreground after:rounded-full"
          : "text-primary-foreground/80"
          }`}
      >
        {item.label}
      </NavigationMenuTrigger>
      <NavigationMenuContent>
        <div className="flex p-0">
          {item.featured && (
            <div className="flex w-56 flex-col justify-center gap-2 bg-muted/30 p-5">
              <p className="font-heading text-sm font-bold text-foreground">
                {item.featured.title}
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {item.featured.description}
              </p>
              <Link
                href={item.featured.href}
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary transition-opacity hover:opacity-80"
              >
                Shop All
                <ChevronRightIcon className="size-3" />
              </Link>
            </div>
          )}
          <div className="flex gap-0">
            {item.columns?.slice(0, MAX_NAV_DROPDOWN_COLUMNS).map((column, ci) => (
              <React.Fragment key={column.title}>
                {ci > 0 && <div className="my-5 w-px bg-border" />}
                <div className="min-w-44 px-5 py-4">
                  <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                    {column.title}
                  </p>
                  <ul className="flex flex-col gap-0.5">
                    {column.links.map((link) => (
                      <li key={link.label}>
                        <NavigationMenuLink asChild>
                          <Link
                            href={link.href}
                            className="group/link relative flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-foreground/80 transition-all hover:bg-muted/50 hover:text-foreground"
                          >
                            <span className="flex-1">{link.label}</span>
                            {link.isNew && (
                              <Badge
                                variant="secondary"
                                className="h-4 rounded-full px-1.5 text-[9px] font-bold leading-none"
                              >
                                NEW
                              </Badge>
                            )}
                            <ChevronRightIcon className="size-3 text-primary-foreground/40 opacity-0 transition-all group-hover/link:translate-x-0.5 group-hover/link:opacity-100" />
                          </Link>
                        </NavigationMenuLink>
                      </li>
                    ))}
                  </ul>
                </div>
              </React.Fragment>
            ))}
          </div>
        </div>
      </NavigationMenuContent>
    </NavigationMenuItem>
  )
}

function UserAvatarMenu({
  name,
  email,
  image,
}: {
  name: string
  email: string
  image?: string | null
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)

  const handleLogout = async () => {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          router.push("/")
        },
        onError: (error) => {
          console.error("Logout failed:", error)
        },
      },
    })
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="lg"
          className="text-primary-foreground/70 hover:bg-white/15 hover:text-primary-foreground relative overflow-hidden"
          aria-label={`${name} account menu`}
        >
          <Avatar className="size-7 border-2 border-primary md:size-7">
            <AvatarImage src={image || ""} alt={`${name}'s avatar`} />
            <AvatarFallback className="bg-primary-foreground/10 text-primary-foreground">
              <UserIcon className="size-4" />
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={10}
        className="w-64 border-border bg-background p-1 text-foreground shadow-lg"
      >
        <div className="px-2 py-2">
          <p className="truncate text-sm font-semibold text-foreground">{name}</p>
          <p className="truncate text-xs text-muted-foreground">{email}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href="/user/account" className="cursor-pointer">
              Manage Account
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/user/orders" className="cursor-pointer">
              My Orders
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/user/wishlist" className="cursor-pointer">
              My Wishlist
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/user/reviews" className="cursor-pointer">
              My Reviews
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
          onClick={handleLogout}
        >
          Logout
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type HeaderProps = {
  categories?: CategoryNode[]
}

export function Header({ categories = [] }: HeaderProps) {
  const { data: session } = useSession()
  const mounted = React.useSyncExternalStore(
    () => () => { },
    () => true,
    () => false,
  )
  const navItems = React.useMemo(() => {
    const items = buildNavItems(categories)
    return [{ label: "Shop", href: "/shop" }, ...items]
  }, [categories])

  return (
    <header className="sticky top-0 z-50 bg-primary text-primary-foreground shadow-sm">
      <div className="h-1 bg-primary-foreground/20" />

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 md:gap-6 md:py-3">
        <div className="flex items-center gap-2 md:gap-3">
          <MobileNav categories={categories} />
          <Logo />
        </div>

        <div className="hidden flex-1 justify-center md:flex">
          <SearchBar />
        </div>

        <div className="flex items-center gap-0.5 md:gap-1">
          {actionLinks.slice(0, -1).map(({ label, icon: Icon, href }) => {
            if (label === "Wishlist") {
              return <WishlistBadgeButton key="wishlist" />
            }
            return (
              <Tooltip key={label}>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="lg"
                    asChild
                    className="text-primary-foreground/70 hover:bg-white/15 hover:text-primary-foreground"
                  >
                    <Link href={href}>
                      <Icon className="size-6 md:size-6" />
                    </Link>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{label}</p>
                </TooltipContent>
              </Tooltip>
            )
          })}

          <CartDrawerTrigger />

          {(() => {
            const loginLink = actionLinks.find((l) => l.label === "Login")
            if (!loginLink) return null
            const { label, icon: Icon, href } = loginLink
            return mounted && session?.user ? (
              <UserAvatarMenu
                key="user-menu"
                name={session.user.name || "Account"}
                email={session.user.email || ""}
                image={session.user.image}
              />
            ) : (
              <Tooltip key={label}>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="lg"
                    asChild
                    className="text-primary-foreground/70 hover:bg-white/15 hover:text-primary-foreground"
                  >
                    <Link href={href}>
                      <Icon className="size-6 md:size-6" />
                    </Link>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{label}</p>
                </TooltipContent>
              </Tooltip>
            )
          })()}
        </div>
      </div>

      <div className="hidden border-t border-primary-foreground/20 bg-primary-foreground/5 md:block">
        <nav className="mx-auto flex max-w-7xl items-center px-4">
          <NavigationMenu viewport={false}>
            <NavigationMenuList>
              {navItems.map((item) => (
                <NavLinkItem key={item.label} item={item} />
              ))}
            </NavigationMenuList>
          </NavigationMenu>
        </nav>
      </div>
    </header>
  )
}
