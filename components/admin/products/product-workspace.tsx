"use client"

import { useState, useCallback, useTransition, useRef } from "react"
import { useRouter } from "next/navigation"
import { PlusIcon } from "lucide-react"
import { toast } from "sonner"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  createProduct,
  updateProduct,
  deleteProduct,
} from "@/actions/products"
import { productSchema } from "@/validation"
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form"
import { ProductList } from "./product-list"
import { ProductEditorPanel } from "./product-editor-panel"
import type { ProductRow } from "@/db/query/products"
import type { BrandRow } from "@/db/query/brands"
import type { CategoryFlat } from "@/db/query/category"

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}

type ProductFormValues = z.infer<typeof productSchema>

type ProductWorkspaceProps = {
  products: ProductRow[]
  brands: BrandRow[]
  categories: CategoryFlat[]
}

export function ProductWorkspace({ products, brands, categories }: ProductWorkspaceProps) {
  const router = useRouter()

  const [selectedProduct, setSelectedProduct] = useState<ProductRow | null>(null)
  const [isPending, startTransition] = useTransition()

  // Create dialog
  const [createOpen, setCreateOpen] = useState(false)
  const createSlugManuallyEdited = useRef(false)

  const createForm = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      slug: "",
      brandId: null,
      isActive: true,
    },
  })

  const selectProduct = useCallback((product: ProductRow) => {
    setSelectedProduct(product)
  }, [])

  const resetNewForm = () => {
    createForm.reset({ name: "", slug: "", brandId: null, isActive: true })
    createSlugManuallyEdited.current = false
  }

  const handleCreate = () => {
    createForm.handleSubmit(async (values) => {
      const name = values.name
      const slug = values.slug
      const brandId = values.brandId || null
      startTransition(async () => {
        try {
          const result = await createProduct({ name, slug, brandId })
          if (result.success) {
            toast.success(`"${result.product!.name}" created`)
            setCreateOpen(false)
            router.refresh()
          } else {
            toast.error(result.message || "Could not create product")
          }
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Could not create product")
        }
      })
    })()
  }

  const handleSave = (values: {
    name: string
    slug: string
    currency: string
    brandId: string | null
    isActive: boolean
    isFeatured: boolean
    tags: string[]
    categoryIds: string[]
    description: string | null
    features: string | null
    moreInformation: string | null
  }) => {
    if (!selectedProduct) return

    startTransition(async () => {
      try {
        const result = await updateProduct(selectedProduct.id, values)
        if (result.success) {
          toast.success("Product saved")
          router.refresh()
        } else {
          toast.error(result.message || "Could not save product")
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not save product")
      }
    })
  }

  const handleDelete = () => {
    if (!selectedProduct) return Promise.resolve()
    const id = selectedProduct.id
    const name = selectedProduct.name
    return new Promise<void>((resolve) => {
      startTransition(async () => {
        try {
          const result = await deleteProduct(id)
          if (result.success) {
            toast.success(`"${name}" deleted`)
            setSelectedProduct(null)
            router.refresh()
          } else {
            toast.error(result.message || "Failed to delete product")
          }
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Could not delete product")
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
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Products</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Manage your product catalog — add, edit, and organize the products sold on your storefront.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => { resetNewForm(); setCreateOpen(true) }} disabled={isPending}>
            <PlusIcon data-icon="inline-start" />
            Add product
          </Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <ProductList
          products={products}
          selectedId={selectedProduct?.id ?? null}
          onSelect={selectProduct}
        />

        <div className="flex flex-col gap-6">
          {selectedProduct ? (
            <ProductEditorPanel
              key={selectedProduct.id}
              product={selectedProduct}
              brands={brands}
              categories={categories}
              onSave={handleSave}
              onDelete={handleDelete}
              saving={isPending}
              deleting={isPending}
            />
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                <p className="text-sm font-medium text-foreground">No product selected</p>
                <p className="text-xs text-muted-foreground">
                  Select a product from the list or create a new one.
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
              <DialogTitle>New product</DialogTitle>
              <DialogDescription>
                Enter the basic details for the new product. You can add variants, images, and more after creation.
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
                        placeholder="e.g. Applod Chicken Bone Broth"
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
                        placeholder="e.g. applod-chicken-bone-broth"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="brandId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Brand</FormLabel>
                    <FormControl>
                      <Select
                        value={field.value ?? ""}
                        onValueChange={(value) => field.onChange(value || null)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select brand (optional)" />
                        </SelectTrigger>
                        <SelectContent>
                          {brands.map((b) => (
                            <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage />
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
