"use client"

import { useState, useCallback, useRef, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Trash2Icon, PlusIcon } from "lucide-react"
import { toast } from "sonner"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Pagination } from "@/components/ui/pagination"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  createCategory,
  updateCategory,
  deleteCategory,
} from "@/actions/category"
import { categorySchema } from "@/validation"
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form"
import { CategoryTree } from "./category-tree"
import { CategoryEditorPanel } from "./category-editor-panel"
import type { CategoryNode } from "@/db/query/category"

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}

type CategoryFormValues = z.infer<typeof categorySchema>

type CategoryWorkspaceProps = {
  tree: CategoryNode[]
  page: number
  totalPages: number
  totalActive: number
  totalAll: number
}

export function CategoryWorkspace({ tree, page, totalPages, totalActive, totalAll }: CategoryWorkspaceProps) {
  const router = useRouter()

  const [selectedCategory, setSelectedCategory] = useState<CategoryNode | null>(null)
  const [isPending, startTransition] = useTransition()

  // Create dialog
  const [createOpen, setCreateOpen] = useState(false)
  const [parentForNew, setParentForNew] = useState<CategoryNode | null>(null)
  const slugManuallyEdited = useRef(false)

  const createForm = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      image: "",
      parentId: null,
      isActive: true,
      showOnHome: false,
    },
  })

  // Tree delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<CategoryNode | null>(null)

  const selectCategory = useCallback((category: CategoryNode) => {
    setSelectedCategory(category)
  }, [])

  const goToPage = (p: number) => {
    router.push(`/admin/categories?page=${p}`)
  }

  const handleSelect = (category: CategoryNode) => {
    selectCategory(category)
  }

  const resetNewForm = (parent?: CategoryNode | null) => {
    setParentForNew(parent ?? null)
    createForm.reset({
      name: "",
      slug: "",
      description: "",
      image: "",
      parentId: parent?.id ?? null,
      isActive: true,
      showOnHome: false,
    })
    slugManuallyEdited.current = false
  }

  const openCreate = useCallback((parent?: CategoryNode) => {
    resetNewForm(parent ?? null)
    setCreateOpen(true)
  }, [])

  const handleCreate = () => {
    createForm.handleSubmit(async (values) => {
      const name = values.name
      const slug = values.slug
      const description = values.description || null
      const parentId = values.parentId ?? null
      const isActive = values.isActive ?? true
      startTransition(async () => {
        try {
          const result = await createCategory({ name, slug, description, parentId, isActive })
          if (result.success) {
            toast.success(`"${result.category!.name}" created`)
            setCreateOpen(false)
            router.refresh()
          } else {
            toast.error(result.message || "Could not create category")
          }
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Could not create category")
        }
      })
    })()
  }

  const handleToggleActive = (category: CategoryNode) => {
    const id = category.id
    const newValue = !category.isActive
    startTransition(async () => {
      try {
        const result = await updateCategory(id, { isActive: newValue })
        if (result.success) {
          toast.success(newValue ? `"${category.name}" is now visible` : `"${category.name}" is now hidden`)
          router.refresh()
        } else {
          toast.error(result.message || "Could not update category")
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not update category")
      }
    })
  }

  const handleSave = (values: CategoryFormValues) => {
    if (!selectedCategory) return
    const id = selectedCategory.id
    startTransition(async () => {
      try {
        const result = await updateCategory(id, values)
        if (result.success) {
          toast.success("Category saved")
          router.refresh()
        } else {
          toast.error(result.message || "Could not save category")
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not save category")
      }
    })
  }

  const handleDelete = () => {
    if (!selectedCategory) return Promise.resolve()
    const id = selectedCategory.id
    const name = selectedCategory.name
    return new Promise<void>((resolve) => {
      startTransition(async () => {
        try {
          const result = await deleteCategory(id)
          if (result.success) {
            toast.success(`"${name}" deleted`)
            setSelectedCategory(null)
            router.refresh()
          } else {
            toast.error(result.message || "Failed to delete category")
          }
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Could not delete category")
        } finally {
          resolve()
        }
      })
    })
  }

  const handleTreeDelete = () => {
    if (!deleteTarget) return Promise.resolve()
    const id = deleteTarget.id
    const name = deleteTarget.name
    return new Promise<void>((resolve) => {
      startTransition(async () => {
        try {
          const result = await deleteCategory(id)
          if (result.success) {
            toast.success(`"${name}" deleted`)
            setDeleteTarget(null)
            if (selectedCategory?.id === id) {
              setSelectedCategory(null)
            }
            router.refresh()
          } else {
            toast.error(result.message || "Failed to delete category")
          }
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Could not delete category")
        } finally {
          resolve()
        }
      })
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Categories</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Manage your category hierarchy — add, edit, and organize categories that power your storefront navigation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => openCreate()} disabled={isPending}>
            <PlusIcon data-icon="inline-start" />
            Add category
          </Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Card className="h-fit">
            <CardHeader className="border-b border-border">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base">Category tree</CardTitle>
                  <p className="text-sm text-muted-foreground">Select a category to edit its details.</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 p-4">
              <CategoryTree
                nodes={tree}
                selectedId={selectedCategory?.id}
                onSelect={handleSelect}
                onEdit={(category) => {
                  selectCategory(category)
                }}
                onAddChild={(parent) => openCreate(parent)}
                onDelete={(category) => {
                  setDeleteTarget(category)
                }}
                onToggleActive={handleToggleActive}
              />
              <Separator />
              <div className="grid grid-cols-2 gap-3 text-center text-sm">
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Active</p>
                  <p className="mt-1 font-semibold text-foreground">{totalActive}</p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Total</p>
                  <p className="mt-1 font-semibold text-foreground">{totalAll}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />
        </div>

        <div className="flex flex-col gap-6">
          {selectedCategory ? (
            <CategoryEditorPanel
              key={selectedCategory.id}
              category={selectedCategory}
              onSave={handleSave}
              onAddSubcategory={() => openCreate(selectedCategory)}
              onDelete={handleDelete}
              saving={isPending}
              deleting={isPending}
            />
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                <p className="text-sm font-medium text-foreground">No category selected</p>
                <p className="text-xs text-muted-foreground">
                  Select a category from the tree or create a new one.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete category</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{deleteTarget?.name}</strong>?
              {deleteTarget && deleteTarget.children.length > 0 && (
                <span className="mt-2 block text-destructive">
                  This category has {deleteTarget.children.length} subcategor{deleteTarget.children.length === 1 ? "y" : "ies"}. Delete those first or reassign them before removing this category.
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={isPending}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleTreeDelete} disabled={isPending || (deleteTarget?.children.length ?? 0) > 0}>
              {isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <Form {...createForm}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {parentForNew ? `Add subcategory under "${parentForNew.name}"` : "New category"}
              </DialogTitle>
              <DialogDescription>
                Enter the details for the new category.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-4">
              <FormField
                control={createForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        onChange={(e) => {
                          field.onChange(e)
                          if (!slugManuallyEdited.current) {
                            createForm.setValue("slug", slugify(e.target.value))
                          }
                        }}
                        placeholder="e.g. Dogs"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="slug"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Slug</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        onChange={(e) => {
                          slugManuallyEdited.current = true
                          field.onChange(slugify(e.target.value))
                        }}
                        placeholder="e.g. dogs"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        value={field.value ?? ""}
                        className="min-h-20"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem>
                    <label className="flex items-center gap-3 rounded-lg border border-border p-3">
                      <div className="flex flex-1 flex-col gap-0.5">
                        <span className="text-sm font-medium text-foreground">Active</span>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </label>
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={isPending}>
                Cancel
              </Button>
              <Button onClick={handleCreate} disabled={isPending}>
                {isPending ? "Creating..." : "Create"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Form>
      </Dialog>
    </div>
  )
}
