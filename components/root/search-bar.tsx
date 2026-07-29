"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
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

const DEFAULT_TRENDING = [
  "Dog Food",
  "Cat Food",
  "Cat Litter",
  "Flea Treatment",
  "Dog Toys",
  "Grooming Kit",
]

const DEFAULT_SUGGESTIONS = [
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
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [value, setValue] = React.useState("")
  const [recent] = React.useState(["Dog Food", "Cat Litter"])
  const [suggestions, setSuggestions] = React.useState<string[]>(DEFAULT_SUGGESTIONS)
  const [trending, setTrending] = React.useState<string[]>(DEFAULT_TRENDING)
  const [loaded, setLoaded] = React.useState(false)
  const ref = React.useRef<HTMLDivElement>(null)
  const debounceRef = React.useRef<ReturnType<typeof setTimeout>>(undefined)

  function navigateToSearch(term: string) {
    const trimmed = term.trim()
    if (!trimmed) return
    setOpen(false)
    router.push(`/search?q=${encodeURIComponent(trimmed)}`)
  }

  // Close dropdown when clicking outside the search container
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // Lazy-load dynamic suggestions from database on first focus and on each query change
  async function loadSuggestions(query?: string) {
    try {
      const url = query
        ? `/api/search/suggestions?q=${encodeURIComponent(query)}`
        : "/api/search/suggestions"
      const res = await fetch(url)
      if (res.ok) {
        const data = await res.json()
        if (data.suggestions && data.suggestions.length > 0) {
          setSuggestions(data.suggestions)
          if (!query) setTrending(data.suggestions.slice(0, 10))
        }
      }
    } catch {
      // Fallback to defaults if fetch fails
    }
  }

  // First focus loads the unfiltered trending list once
  async function loadSuggestionsOnce() {
    if (loaded) return
    setLoaded(true)
    await loadSuggestions()
  }

  React.useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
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
        <div className="flex items-center rounded-full border border-white/15 bg-white/10 ring-1 ring-white/10 transition-all duration-200 focus-within:border-white/15 focus-within:bg-white/15 focus-within:ring-white/15">
          <div className="flex size-10 shrink-0 items-center justify-center">
            <SearchIcon className="size-4 text-primary-foreground/60" />
          </div>
          <CommandPrimitive.Input
            placeholder="What does your pet need?"
            value={value}
            onValueChange={(val) => {
              setValue(val)
              setOpen(true)
              if (debounceRef.current) clearTimeout(debounceRef.current)
              if (val.trim()) {
                debounceRef.current = setTimeout(() => void loadSuggestions(val.trim()), 1000)
              }
            }}
            onFocus={() => {
              setOpen(true)
              void loadSuggestionsOnce()
            }}
            onKeyDown={(e: React.KeyboardEvent) => {
              if (e.key === "Enter" && value.trim()) {
                navigateToSearch(value)
              }
            }}
            className="h-10 flex-1 bg-transparent text-sm text-primary-foreground placeholder:text-primary-foreground/50 outline-none border-none focus:outline-none focus:ring-0"
          />
          {value && (
            <Button
              variant="ghost"
              size="icon"
              className="mr-1 size-7 rounded-full text-primary-foreground/50 hover:text-primary-foreground"
              onClick={() => {
                if (debounceRef.current) clearTimeout(debounceRef.current)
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
                        onSelect={() => navigateToSearch(item)}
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
                        onSelect={() => navigateToSearch(item)}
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
                        onSelect={() => navigateToSearch(suggestion)}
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