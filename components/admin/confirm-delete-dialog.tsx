"use client"

import { useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"

type ConfirmDeleteDialogProps = {
  onConfirm: () => void | Promise<void>
  itemLabel?: string
  children: ReactNode
}

export function ConfirmDeleteDialog({ onConfirm, itemLabel, children }: ConfirmDeleteDialogProps) {
  const [open, setOpen] = useState(false)

  async function handleConfirm() {
    try {
      await onConfirm()
    } finally {
      setOpen(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {itemLabel || "item"}</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete this{itemLabel ? ` ${itemLabel.toLowerCase()}` : ""}? This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleConfirm}>
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
