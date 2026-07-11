"use client"

import { ChevronDownIcon, ChevronUpIcon, GripVerticalIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import type { HeroSlide } from "@/types"

type HeroSlideReorderDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  slides: HeroSlide[]
  onChange: (slides: HeroSlide[]) => void
  onSave: () => void
}

export function HeroSlideReorderDialog({
  open,
  onOpenChange,
  slides,
  onChange,
  onSave,
}: HeroSlideReorderDialogProps) {
  const move = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= slides.length) return

    const next = [...slides]
    const [item] = next.splice(index, 1)
    next.splice(targetIndex, 0, item)
    onChange(next.map((slide, order) => ({ ...slide, order: order + 1 })))
  }

  const handleSave = () => {
    onSave()
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Reorder slides</DialogTitle>
          <DialogDescription>Change the order that slides appear in the public carousel.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2">
          {slides.map((slide, index) => (
            <div key={slide.id} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5">
              <GripVerticalIcon className="size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{slide.title}</p>
                <p className="truncate text-xs text-muted-foreground">{slide.href}</p>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon-sm"
                  onClick={() => move(index, "up")}
                  disabled={index === 0}
                >
                  <ChevronUpIcon />
                  <span className="sr-only">Move up</span>
                </Button>
                <Button
                  variant="outline"
                  size="icon-sm"
                  onClick={() => move(index, "down")}
                  disabled={index === slides.length - 1}
                >
                  <ChevronDownIcon />
                  <span className="sr-only">Move down</span>
                </Button>
              </div>
            </div>
          ))}
        </div>

        <Separator />

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Save order</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
