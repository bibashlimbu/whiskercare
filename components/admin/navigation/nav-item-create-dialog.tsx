"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Form } from "@/components/ui/form"
import { navItemSchema } from "@/validation"
import { createNavItem } from "@/actions/navigation"
import { NavItemFormFields } from "./nav-item-form-fields"
import type { AdminNavItem } from "@/db/query/navigation"
import type { CategoryFlat } from "@/db/query/category"

type NavItemFormValues = z.infer<typeof navItemSchema>

type NavItemCreateDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  categories: CategoryFlat[]
  parentId: string | null
  onCreated?: (item: AdminNavItem) => void
}

export function NavItemCreateDialog({
  open,
  onOpenChange,
  categories,
  parentId,
  onCreated,
}: NavItemCreateDialogProps) {
  const isTopLevel = parentId === null
  const [saving, setSaving] = useState(false)

  const form = useForm<NavItemFormValues>({
    resolver: zodResolver(navItemSchema),
    defaultValues: {
      label: "",
      linkType: "page",
      categoryId: null,
      customUrl: "",
      columnGroup: "",
      badge: "",
      position: undefined,
      isActive: true,
    },
  })

  const handleSubmit = form.handleSubmit(async (values) => {
    setSaving(true)
    try {
      const result = await createNavItem({
        ...values,
        parentId: parentId ?? undefined,
      })
      if (result.success) {
        toast.success("Nav item created")
        onCreated?.(result.navItem as unknown as AdminNavItem)
        onOpenChange(false)
        form.reset()
      } else {
        toast.error(result.message || "Could not create nav item")
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not create nav item",
      )
    } finally {
      setSaving(false)
    }
  })

  const handleCancel = () => {
    onOpenChange(false)
    form.reset()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) handleCancel()
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isTopLevel ? "Add nav item" : "Add sub-item"}
          </DialogTitle>
          <DialogDescription>
            {isTopLevel
              ? "Create a new top-level navigation item for the storefront menu."
              : "Create a child item that appears in this item's dropdown menu."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            id="nav-item-create-form"
            onSubmit={handleSubmit}
            className="flex flex-col gap-5"
          >
            <NavItemFormFields
              form={form}
              categories={categories}
              isTopLevel={isTopLevel}
            />
          </form>
        </Form>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="nav-item-create-form"
            disabled={saving}
          >
            {saving ? "Adding..." : "Add"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
