"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Cat,
  UserIcon,
  PackageIcon,
  HeartIcon,
  StarIcon,
  ArrowLeftIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"

const navItems = [
  { title: "My Account", url: "/user/account", icon: UserIcon },
  { title: "Orders", url: "/user/orders", icon: PackageIcon },
  { title: "Wishlist", url: "/user/wishlist", icon: HeartIcon },
  { title: "Reviews", url: "/user/reviews", icon: StarIcon },
]

export function UserSidebar() {
  const pathname = usePathname()

  return (
    <aside
      className="sticky top-[var(--site-header-height)] hidden w-64 shrink-0 flex-col border-r border-border bg-sidebar text-sidebar-foreground md:flex"
      style={{ height: "calc(100svh - var(--site-header-height))" }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-border px-3 py-3">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
          <Cat className="size-4" />
        </div>
        <span className="truncate text-sm font-semibold">
          My Account
        </span>
      </div>

      {/* Nav items */}
      <nav className="flex flex-1 flex-col gap-1 px-2 py-3">
        {navItems.map((item) => {
          const isActive = pathname === item.url
          return (
            <div key={item.url}>
              <Link
                href={item.url}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                )}
              >
                <item.icon className="size-4 shrink-0" />
                <span className="truncate">{item.title}</span>
              </Link>
            </div>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-border px-2 py-3">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
        >
          <ArrowLeftIcon className="size-4 shrink-0" />
          <span className="truncate">Back to Store</span>
        </Link>
      </div>
    </aside>
  )
}
