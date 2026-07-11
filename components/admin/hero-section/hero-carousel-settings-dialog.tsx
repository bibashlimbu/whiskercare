"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import type { HeroCarouselSettings } from "@/types"

type HeroCarouselSettingsDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  value: HeroCarouselSettings
  onChange: (next: HeroCarouselSettings) => void
  onApply: (next: HeroCarouselSettings) => void
}

export function HeroCarouselSettingsDialog({
  open,
  onOpenChange,
  value,
  onChange,
  onApply,
}: HeroCarouselSettingsDialogProps) {
  const [draft, setDraft] = useState(value)
  const [intervalText, setIntervalText] = useState(String(value.intervalMs))

  const update = (patch: Partial<HeroCarouselSettings>) => {
    setDraft((current) => ({ ...current, ...patch }))
  }

  const clampIntervalMs = (value: string) => {
    const parsed = Number(value)
    if (!Number.isFinite(parsed)) return draft.intervalMs
    return Math.max(1000, Math.floor(parsed))
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setDraft(value)
      setIntervalText(String(value.intervalMs))
    }
    onOpenChange(nextOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Carousel settings</DialogTitle>
          <DialogDescription>Adjust the public hero carousel behavior from one place.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3">
            <label className="flex items-center justify-between gap-4 rounded-lg border border-border px-3 py-2.5">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-foreground">Autoplay</span>
                <span className="text-xs text-muted-foreground">Advance slides automatically.</span>
              </div>
              <Switch checked={draft.autoplay} onCheckedChange={(checked) => update({ autoplay: checked })} />
            </label>
            <label className="flex items-center justify-between gap-4 rounded-lg border border-border px-3 py-2.5">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-foreground">Loop</span>
                <span className="text-xs text-muted-foreground">Keep the carousel cycling.</span>
              </div>
              <Switch checked={draft.loop} onCheckedChange={(checked) => update({ loop: checked })} />
            </label>
            <label className="flex items-center justify-between gap-4 rounded-lg border border-border px-3 py-2.5">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-foreground">Show arrows</span>
                <span className="text-xs text-muted-foreground">Display previous and next buttons.</span>
              </div>
              <Switch checked={draft.showArrows} onCheckedChange={(checked) => update({ showArrows: checked })} />
            </label>
            <label className="flex items-center justify-between gap-4 rounded-lg border border-border px-3 py-2.5">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-foreground">Show dots</span>
                <span className="text-xs text-muted-foreground">Display pagination dots.</span>
              </div>
              <Switch checked={draft.showDots} onCheckedChange={(checked) => update({ showDots: checked })} />
            </label>
          </div>

          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium text-foreground">Autoplay interval</span>
            <Input
              type="number"
              min={1000}
              step={500}
              value={intervalText}
              onChange={(event) => {
                const nextValue = event.target.value
                setIntervalText(nextValue)
                if (nextValue === "") return

                const parsed = Number(nextValue)
                if (!Number.isNaN(parsed)) {
                  update({ intervalMs: parsed })
                }
              }}
            />
          </label>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              const parsedInterval = clampIntervalMs(intervalText)
              const nextDraft = {
                ...draft,
                intervalMs: parsedInterval,
              }

              setDraft(nextDraft)
              onChange(nextDraft)
              onApply(nextDraft)
              onOpenChange(false)
            }}
          >
            Apply settings
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
