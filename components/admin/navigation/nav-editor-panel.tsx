"use client"

import { useEffect } from "react"
import { Trash2Icon, CheckIcon, PlusIcon, ArrowUpIcon, ArrowDownIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { ConfirmDeleteDialog } from "@/components/admin/confirm-delete-dialog"
import { navItemSchema } from "@/validation"
import { Form } from "@/components/ui/form"
import { NavItemFormFields } from "./nav-item-form-fields"
import type { AdminNavItem } from "@/db/query/navigation"
import type { CategoryFlat } from "@/db/query/category"

type NavItemFormValues = z.infer<typeof navItemSchema>

type NavEditorPanelProps = {
  item: AdminNavItem
  categories: CategoryFlat[]
  saving: boolean
  onSave: (values: Record<string, unknown>) => void
  onAddChild?: () => void
  onDelete: () => void
  onBack?: () => void
  onMoveUp?: () => void
  onMoveDown?: () => void
}

export function NavEditorPanel({
  item,
  categories,
  saving,
  onSave,
  onAddChild,
  onDelete,
  onBack,
  onMoveUp,
  onMoveDown,
}: NavEditorPanelProps) {
  const form = useForm<NavItemFormValues>({
    resolver: zodResolver(navItemSchema),
    defaultValues: {
      label: item.label,
      linkType: item.linkType,
      categoryId: item.categoryId,
      customUrl: item.customUrl,
      columnGroup: item.columnGroup,
      badge: item.badge,
      position: item.position,
      isActive: item.isActive,
    },
  })

  useEffect(() => {
    form.reset({
      label: item.label,
      linkType: item.linkType,
      categoryId: item.categoryId,
      customUrl: item.customUrl,
      columnGroup: item.columnGroup,
      badge: item.badge,
      position: item.position,
      isActive: item.isActive,
    })
  }, [item.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const isTopLevel = item.parentId === null

  const handleSave = () => {
    form.handleSubmit((values) => {
      onSave(values as Record<string, unknown>)
    })()
  }

  return (
    <Form {...form}>
      <Card>
        <CardHeader className="border-b border-border">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-base">
                {isTopLevel ? "Top-level item" : "Sub-item"} details
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Configure the label, link type, and visibility for this nav item.
              </p>
            </div>
            {onBack && (
              <Button variant="ghost" size="sm" onClick={onBack}>
                Back to list
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-5 p-4">
          <NavItemFormFields
            form={form}
            categories={categories}
            isTopLevel={item.parentId === null}
          />

          <Separator />

          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={handleSave} disabled={saving}>
              <CheckIcon data-icon="inline-start" />
              {saving ? "Saving..." : "Save changes"}
            </Button>
            {onAddChild && (
              <Button variant="outline" onClick={onAddChild} disabled={saving}>
                <PlusIcon data-icon="inline-start" />
                Add sub-item
              </Button>
            )}
            {onMoveUp && (
              <Button variant="outline" size="icon" onClick={onMoveUp} disabled={saving} title="Move up">
                <ArrowUpIcon className="size-4" />
              </Button>
            )}
            {onMoveDown && (
              <Button variant="outline" size="icon" onClick={onMoveDown} disabled={saving} title="Move down">
                <ArrowDownIcon className="size-4" />
              </Button>
            )}
            <ConfirmDeleteDialog onConfirm={onDelete} itemLabel="nav item">
              <Button variant="ghost" type="button" disabled={saving} className="text-destructive hover:text-destructive">
                <Trash2Icon data-icon="inline-start" />
                Delete
              </Button>
            </ConfirmDeleteDialog>
          </div>
        </CardContent>
      </Card>
    </Form>
  )
}
