"use client"

import * as React from "react"
import {
  SearchIcon,
  TrendingUpIcon,
  ClockIcon,
  XIcon,
} from "lucide-react"
import {
  Command,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from "@/components/ui/command"
import { Command as CommandPrimitive } from "cmdk"
import { Button } from "@/components/ui/button"

const trending = [
  "Dog Food",
  "Cat Food",
  "Cat Litter",
  "Flea Treatment",
  "Dog Toys",
  "Grooming Kit",
]

const suggestions = [
  "Dog Food",
  "Cat Food",
  "Cat Litter",
  "Flea Treatment",
  "Dog Toys",
  "Pet Bed",
  "Grooming Kit",
  "Pet Carrier",
  "Bird Cage",
  "Fish Tank",
  "Dog Collar",
  "Cat Tree",
  "Pet Shampoo",
  "Dental Treats",
  "Training Pads",
]

export function SearchBar() {
  const [open, setOpen] = React.useState(false)
  const [value, setValue] = React.useState("")
  const [recent] = React.useState(["Dog Food", "Cat Litter"])
  const ref = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const filtered = suggestions.filter((s) =>
    s.toLowerCase().includes(value.toLowerCase())
  )

  return (
    <div ref={ref} className="relative w-full max-w-xl">
      <Command
        shouldFilter={false}
        className="overflow-visible bg-transparent p-0 shadow-none"
      >
        <div className="flex items-center rounded-full border border-white/20 bg-white/10 ring-1 ring-white/10 transition-all duration-200 focus-within:border-white/40 focus-within:bg-white/20 focus-within:ring-white/30">
          <div className="flex size-10 shrink-0 items-center justify-center">
            <SearchIcon className="size-4 text-primary-foreground/60" />
          </div>
          <CommandPrimitive.Input
            placeholder="What does your pet need?"
            value={value}
            onValueChange={(val) => {
              setValue(val)
              setOpen(val.length > 0)
            }}
            onFocus={() => setOpen(true)}
            className="h-10 flex-1 bg-transparent text-sm text-primary-foreground placeholder:text-primary-foreground/50 outline-none border-none focus:outline-none focus:ring-0"
          />
          {value && (
            <Button
              variant="ghost"
              size="icon"
              className="mr-1 size-7 rounded-full text-primary-foreground/50 hover:text-primary-foreground"
              onClick={() => {
                setValue("")
                setOpen(false)
              }}
            >
              <XIcon className="size-3.5" />
              <span className="sr-only">Clear</span>
            </Button>
          )}
        </div>
        {open && (
          <div className="absolute top-full left-0 right-0 z-50 mt-2">
            <div className="origin-top-right overflow-hidden rounded-xl border border-border bg-background shadow-lg animate-in fade-in-0 zoom-in-95">
              <CommandList className="max-h-96">
                <CommandEmpty className="py-10 text-center">
                  <SearchIcon className="mx-auto mb-3 size-6 text-muted/30" />
                  <p className="text-sm font-medium text-muted-foreground">
                    No results for &ldquo;{value}&rdquo;
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground/60">
                    Try checking your spelling or use a different term
                  </p>
                </CommandEmpty>
                {!value && recent.length > 0 && (
                  <CommandGroup
                    heading={
                      <span className="flex items-center gap-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        <ClockIcon className="size-3" />
                        Recent Searches
                      </span>
                    }
                  >
                    {recent.map((item) => (
                      <CommandItem
                        key={item}
                        value={item}
                        onSelect={() => {
                          setValue(item)
                        }}
                        className="flex items-center gap-3 px-3 py-2.5 aria-selected:bg-muted/50"
                      >
                        <ClockIcon className="size-4 shrink-0 text-muted-foreground/40" />
                        <span className="flex-1 text-sm text-foreground/80">{item}</span>
                        <kbd className="hidden rounded-md border bg-muted/50 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground/60 md:inline">
                          ↵
                        </kbd>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                {!value && (
                  <CommandGroup
                    heading={
                      <span className="flex items-center gap-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        <TrendingUpIcon className="size-3" />
                        Trending
                      </span>
                    }
                  >
                    {trending.map((item) => (
                      <CommandItem
                        key={item}
                        value={item}
                        onSelect={() => {
                          setValue(item)
                        }}
                        className="flex items-center gap-3 px-3 py-2.5 aria-selected:bg-muted/50"
                      >
                        <TrendingUpIcon className="size-4 shrink-0 text-primary/40" />
                        <span className="flex-1 text-sm text-foreground/80">{item}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                {value && (
                  <CommandGroup
                    heading={
                      <span className="px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Products
                      </span>
                    }
                  >
                    {filtered.map((suggestion) => (
                      <CommandItem
                        key={suggestion}
                        value={suggestion}
                        onSelect={() => {
                          setOpen(false)
                          setValue("")
                        }}
                        className="flex items-center gap-3 px-3 py-2.5 aria-selected:bg-muted/50"
                      >
                        <SearchIcon className="size-4 shrink-0 text-muted-foreground/40" />
                        <span className="flex-1 text-sm font-medium text-foreground">
                          {suggestion}
                        </span>
                        <kbd className="hidden rounded-md border bg-muted/50 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground/60 md:inline">
                          ↵
                        </kbd>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
              </CommandList>
            </div>
          </div>
        )}
      </Command>
    </div>
  )
}