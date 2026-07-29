"use client"

import { useState } from "react"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export type AssignmentPickerItem = {
  id: string
  name: string
  subtitle?: string | null
}

type AssignmentPickerDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  items: AssignmentPickerItem[]
  selectedIds: Set<string>
  onToggle: (id: string) => void
  title?: string
  description?: string
}

export function AssignmentPickerDialog({
  open,
  onOpenChange,
  items,
  selectedIds,
  onToggle,
  title = "Select items",
  description = "Search and select items.",
}: AssignmentPickerDialogProps) {
  const [query, setQuery] = useState("")

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) setQuery("")
    onOpenChange(nextOpen)
  }

  const filtered = items.filter((item) => {
    if (!query) return true
    const q = query.toLowerCase()
    return (
      item.name.toLowerCase().includes(q) ||
      item.subtitle?.toLowerCase().includes(q)
    )
  })

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <Input
          placeholder="Search..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        <ScrollArea className="max-h-80">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No items match your search.
            </p>
          ) : (
            <div className="flex flex-col gap-1">
              {filtered.map((item) => {
                const isSelected = selectedIds.has(item.id)
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onToggle(item.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-muted",
                      isSelected && "bg-primary/5",
                    )}
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate font-medium text-foreground">
                        {item.name}
                      </span>
                      {item.subtitle && (
                        <span className="truncate text-xs text-muted-foreground">
                          {item.subtitle}
                        </span>
                      )}
                    </div>
                    {isSelected ? (
                      <Badge variant="default" className="shrink-0">
                        Assigned
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="shrink-0">
                        Add
                      </Badge>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}
