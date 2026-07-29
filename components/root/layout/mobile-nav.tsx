"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import {
  MenuIcon,
  ChevronRightIcon,
} from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import type { PublicNavItem } from "@/db/query/navigation"

type MobileNavProps = {
  navItems: PublicNavItem[]
}

export function MobileNav({ navItems }: MobileNavProps) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="text-primary-foreground/70 hover:text-primary-foreground"
        >
          <MenuIcon className="size-5" />
          <span className="sr-only">Open menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-80 border-primary-foreground/20 bg-background p-0">
        <SheetHeader className="border-b border-border px-4 py-4">
          <SheetTitle className="flex items-center gap-3">
            <Image
              src="/logo.svg"
              alt="WhiskerCare Hub"
              width={32}
              height={32}
              className="size-8"
            />
            <span className="font-heading text-base font-bold text-foreground">
              WhiskerCare Hub
            </span>
          </SheetTitle>
        </SheetHeader>
        <div className="flex flex-col overflow-y-auto pb-8">
          {navItems.map((item) => {
            if (item.columns.length === 0) {
              const linkProps = item.external
                ? { href: item.href, target: "_blank", rel: "noopener noreferrer" }
                : { href: item.href }
              return (
                <div key={item.id} className="border-b border-border">
                  <SheetClose asChild>
                    <Link
                      {...linkProps}
                      className="flex items-center gap-3 px-4 py-3.5 text-sm font-medium text-foreground/80 transition-colors hover:bg-muted/50 hover:text-foreground"
                    >
                      <span className="flex-1">{item.label}</span>
                      <ChevronRightIcon className="size-4 text-muted-foreground/40" />
                    </Link>
                  </SheetClose>
                </div>
              )
            }

            return (
              <div key={item.id} className="border-b border-border">
                <div className="flex items-center gap-3 px-4 pt-4 pb-1.5">
                  <span className="font-heading text-sm font-bold text-foreground">
                    {item.label}
                  </span>
                </div>
                <div className="flex flex-col px-4 pb-3">
                  {item.columns.map((column) => (
                    <div key={column.title || "ungrouped"} className="py-1">
                      {column.title && (
                        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {column.title}
                        </p>
                      )}
                      <div className="flex flex-col">
                        {column.children.map((child) => {
                          const linkProps = child.external
                            ? { href: child.href, target: "_blank", rel: "noopener noreferrer" }
                            : { href: child.href }
                          return (
                            <SheetClose key={child.id} asChild>
                              <Link
                                {...linkProps}
                                className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-foreground/70 transition-colors hover:bg-muted/50 hover:text-foreground"
                              >
                                <ChevronRightIcon className="size-3 shrink-0 text-muted-foreground/30" />
                                <span className="flex-1">{child.label}</span>
                                {child.badge && (
                                  <Badge
                                    variant="default"
                                    className="h-4 rounded-full px-1.5 text-[8px] font-bold leading-none"
                                  >
                                    {child.badge}
                                  </Badge>
                                )}
                              </Link>
                            </SheetClose>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </SheetContent>
    </Sheet>
  )
}
