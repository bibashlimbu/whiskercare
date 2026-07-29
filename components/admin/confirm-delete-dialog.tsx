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

type ConfirmDialogProps = {
  onConfirm: () => void | Promise<void>
  title?: string
  description?: string
  confirmLabel?: string
  confirmVariant?: "destructive" | "default"
  itemLabel?: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children?: ReactNode
}

export function ConfirmDialog({
  onConfirm,
  title,
  description,
  confirmLabel,
  confirmVariant = "destructive",
  itemLabel,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  children,
}: ConfirmDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false)

  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : internalOpen
  const setOpen = isControlled
    ? (v: boolean) => controlledOnOpenChange?.(v)
    : setInternalOpen

  const dialogTitle = title ?? `Delete ${itemLabel || "item"}`
  const dialogDescription =
    description ??
    `Are you sure you want to delete this${itemLabel ? ` ${itemLabel.toLowerCase()}` : ""}? This action cannot be undone.`
  const buttonLabel = confirmLabel ?? "Delete"

  async function handleConfirm() {
    try {
      await onConfirm()
    } finally {
      setOpen(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {children && (
        <DialogTrigger asChild>
          {children}
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{dialogTitle}</DialogTitle>
          <DialogDescription>{dialogDescription}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button variant={confirmVariant} onClick={handleConfirm}>
            {buttonLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ConfirmDeleteDialog({
  itemLabel,
  ...rest
}: Omit<ConfirmDialogProps, "title" | "description" | "confirmLabel"> & {
  itemLabel?: string
}) {
  return <ConfirmDialog itemLabel={itemLabel} {...rest} />
}
