"use client"

import { useState, useCallback, useTransition, useRef } from "react"
import { useRouter } from "next/navigation"
import { Building2Icon, PlusIcon, CircleCheckIcon, CircleXIcon } from "lucide-react"
import { toast } from "sonner"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Pagination } from "@/components/ui/pagination"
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
  createBrand,
  updateBrand,
  deleteBrand,
} from "@/actions/brands"
import { brandSchema } from "@/validation"
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form"
import { BrandEditorPanel } from "./brand-editor-panel"
import type { BrandRow } from "@/db/query/brands"
import { cn } from "@/lib/utils"

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}

type BrandFormValues = z.infer<typeof brandSchema>

type BrandWorkspaceProps = {
  brands: BrandRow[]
  page: number
  totalPages: number
  total: number
}

export function BrandWorkspace({ brands, page, totalPages, total }: BrandWorkspaceProps) {
  const router = useRouter()

  const [selectedBrand, setSelectedBrand] = useState<BrandRow | null>(null)
  const [isPending, startTransition] = useTransition()

  // Create dialog
  const [createOpen, setCreateOpen] = useState(false)
  const createSlugManuallyEdited = useRef(false)

  const createForm = useForm<BrandFormValues>({
    resolver: zodResolver(brandSchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      logo: "",
      website: "",
      isActive: true,
      showOnHome: false,
    },
  })

  const selectBrand = useCallback((brand: BrandRow) => {
    setSelectedBrand(brand)
  }, [])

  const goToPage = (p: number) => {
    router.push(`/admin/brands?page=${p}`)
  }

  const resetNewForm = () => {
    createForm.reset({
      name: "",
      slug: "",
      description: "",
      logo: "",
      website: "",
      isActive: true,
      showOnHome: false,
    })
    createSlugManuallyEdited.current = false
  }

  const handleCreate = () => {
    createForm.handleSubmit(async (values) => {
      const name = values.name
      const slug = values.slug
      const description = values.description || null
      const isActive = values.isActive ?? true
      const showOnHome = values.showOnHome ?? false
      startTransition(async () => {
        try {
          const result = await createBrand({ name, slug, description, isActive, showOnHome })
          if (result.success) {
            toast.success(`"${result.brand!.name}" created`)
            setCreateOpen(false)
            router.refresh()
          } else {
            toast.error(result.message || "Could not create brand")
          }
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Could not create brand")
        }
      })
    })()
  }

  const handleSave = (values: BrandFormValues) => {
    if (!selectedBrand) return
    const id = selectedBrand.id
    startTransition(async () => {
      try {
        const result = await updateBrand(id, values)
        if (result.success) {
          toast.success("Brand saved")
          router.refresh()
        } else {
          toast.error(result.message || "Could not save brand")
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not save brand")
      }
    })
  }

  const handleDelete = () => {
    if (!selectedBrand) return Promise.resolve()
    const id = selectedBrand.id
    const name = selectedBrand.name
    return new Promise<void>((resolve) => {
      startTransition(async () => {
        try {
          const result = await deleteBrand(id)
          if (result.success) {
            toast.success(`"${name}" deleted`)
            setSelectedBrand(null)
            router.refresh()
          } else {
            toast.error(result.message || "Failed to delete brand")
          }
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Could not delete brand")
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
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Brands</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Manage product brands — add, edit, and organize the brands that appear on your storefront.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => { resetNewForm(); setCreateOpen(true) }} disabled={isPending}>
            <PlusIcon data-icon="inline-start" />
            Add brand
          </Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Card className="h-fit">
            <CardHeader className="border-b border-border">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base">All brands</CardTitle>
                  <p className="text-sm text-muted-foreground">Select a brand to edit its details.</p>
                </div>
                <p className="text-sm text-muted-foreground">{total} total</p>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-1 p-3">
              {brands.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-16 text-center">
                  <p className="text-sm text-muted-foreground">No brands yet.</p>
                  <p className="text-xs text-muted-foreground">Create your first brand to get started.</p>
                </div>
              ) : (
                brands.map((brand) => (
                  <button
                    key={brand.id}
                    type="button"
                    onClick={() => selectBrand(brand)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors hover:bg-muted/30",
                      selectedBrand?.id === brand.id
                        ? "border-primary/50 bg-muted/50"
                        : "border-transparent",
                    )}
                  >
                    <Building2Icon className="size-4 shrink-0 text-muted-foreground" />
                    <span
                      className={cn(
                        "flex-1 text-sm font-medium",
                        !brand.isActive && "text-muted-foreground line-through",
                      )}
                    >
                      {brand.name}
                    </span>
                    <span className="hidden text-[11px] text-muted-foreground/60 md:inline">
                      /{brand.slug}
                    </span>
                    {brand.isActive ? (
                      <CircleCheckIcon className="size-3.5 text-primary" />
                    ) : (
                      <CircleXIcon className="size-3.5 text-muted-foreground/40" />
                    )}
                  </button>
                ))
              )}
            </CardContent>
          </Card>
          <Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />
        </div>

        <div className="flex flex-col gap-6">
          {selectedBrand ? (
            <BrandEditorPanel
              key={selectedBrand.id}
              brand={selectedBrand}
              onSave={handleSave}
              onDelete={handleDelete}
              saving={isPending}
              deleting={isPending}
            />
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                <p className="text-sm font-medium text-foreground">No brand selected</p>
                <p className="text-xs text-muted-foreground">
                  Select a brand from the list or create a new one.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <Form {...createForm}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New brand</DialogTitle>
              <DialogDescription>
                Enter the details for the new brand.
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
                          if (!createSlugManuallyEdited.current) {
                            createForm.setValue("slug", slugify(e.target.value))
                          }
                        }}
                        placeholder="e.g. Royal Canin"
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
                          createSlugManuallyEdited.current = true
                          field.onChange(slugify(e.target.value))
                        }}
                        placeholder="e.g. royal-canin"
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
              <FormField
                control={createForm.control}
                name="showOnHome"
                render={({ field }) => (
                  <FormItem>
                    <label className="flex items-center gap-3 rounded-lg border border-border p-3">
                      <div className="flex flex-1 flex-col gap-0.5">
                        <span className="text-sm font-medium text-foreground">Show on home page</span>
                        <span className="text-xs text-muted-foreground">
                          Enables it to appear in the home page brand section.
                        </span>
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
