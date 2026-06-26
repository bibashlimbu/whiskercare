"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import {
  MenuIcon,
  ChevronRightIcon,
  CatIcon,
  DogIcon,
  BirdIcon,
  PillIcon,
  PawPrintIcon,
  StethoscopeIcon,
  SparklesIcon,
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
import { Separator } from "@/components/ui/separator"
import { navItems } from "@/lib/navigation-data"

const navIcons: Record<string, React.ElementType> = {
  Cats: CatIcon,
  Dogs: DogIcon,
  Birds: BirdIcon,
  Pharmacy: PillIcon,
  "Shop by Breed": PawPrintIcon,
  "Consult Vet": StethoscopeIcon,
}

export function MobileNav() {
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
            const Icon = navIcons[item.label]
            return item.columns ? (
              <div key={item.label} className="border-b border-border">
                <div className="flex items-center gap-3 px-4 pt-4 pb-1.5">
                  {Icon && (
                    <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10">
                      <Icon className="size-3.5 text-primary" />
                    </div>
                  )}
                  <Link
                    href={item.href}
                    className="font-heading text-sm font-bold text-foreground"
                  >
                    {item.label}
                  </Link>
                </div>
                {item.featured && (
                  <SheetClose asChild>
                    <Link
                      href={item.featured.href}
                      className="mx-4 mb-2 flex items-center gap-3 rounded-lg bg-primary/5 px-3 py-2.5 transition-colors hover:bg-primary/10"
                    >
                      <SparklesIcon className="size-4 shrink-0 text-primary" />
                      <div>
                        <p className="text-xs font-semibold text-primary">
                          {item.featured.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {item.featured.description}
                        </p>
                      </div>
                      <ChevronRightIcon className="ml-auto size-4 shrink-0 text-primary/50" />
                    </Link>
                  </SheetClose>
                )}
                <div className="flex flex-col px-4 pb-3">
                  {item.columns.map((column) => (
                    <div key={column.title} className="py-1">
                      <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {column.title}
                      </p>
                      <div className="flex flex-col">
                        {column.links.map((link) => (
                          <SheetClose key={link.label} asChild>
                            <Link
                              href={link.href}
                              className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-foreground/70 transition-colors hover:bg-muted/50 hover:text-foreground"
                            >
                              <ChevronRightIcon className="size-3 shrink-0 text-muted-foreground/30" />
                              <span className="flex-1">{link.label}</span>
                              {link.isNew && (
                                <Badge
                                  variant="default"
                                  className="h-4 rounded-full px-1.5 text-[8px] font-bold leading-none"
                                >
                                  NEW
                                </Badge>
                              )}
                            </Link>
                          </SheetClose>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div key={item.label} className="border-b border-border">
                <SheetClose asChild>
                  <Link
                    href={item.href}
                    className="flex items-center gap-3 px-4 py-3.5 text-sm font-medium text-foreground/80 transition-colors hover:bg-muted/50 hover:text-foreground"
                  >
                    {Icon && (
                      <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10">
                        <Icon className="size-3.5 text-primary" />
                      </div>
                    )}
                    <span className="flex-1">{item.label}</span>
                    <ChevronRightIcon className="size-4 text-muted-foreground/40" />
                  </Link>
                </SheetClose>
              </div>
            )
          })}
        </div>
      </SheetContent>
    </Sheet>
  )
}