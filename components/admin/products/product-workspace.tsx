"use client"

import { useState, useCallback, useTransition, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import { PlusIcon, SearchIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
  page: number
  totalPages: number
  total: number
  search: string
  categoryId: string
  brandId: string
  status: string
  stockStatus: string
  minPrice: string
  maxPrice: string
}

function buildQuery(filters: {
  q?: string
  category?: string
  brand?: string
  status?: string
  stock?: string
  minPrice?: string
  maxPrice?: string
}, page: number) {
  const params = new URLSearchParams()
  if (filters.q) params.set("q", filters.q)
  if (filters.category) params.set("category", filters.category)
  if (filters.brand) params.set("brand", filters.brand)
  if (filters.status && filters.status !== "all") params.set("status", filters.status)
  if (filters.stock) params.set("stock", filters.stock)
  if (filters.minPrice) params.set("minPrice", filters.minPrice)
  if (filters.maxPrice) params.set("maxPrice", filters.maxPrice)
  if (page > 1) params.set("page", String(page))
  const qs = params.toString()
  return `/admin/products${qs ? `?${qs}` : ""}`
}

export function ProductWorkspace({
  products, brands, categories, page, totalPages, total,
  search: initialSearch, categoryId: initialCategoryId, brandId: initialBrandId,
  status: initialStatus, stockStatus: initialStockStatus,
  minPrice: initialMinPrice, maxPrice: initialMaxPrice,
}: ProductWorkspaceProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const [selectedProduct, setSelectedProduct] = useState<ProductRow | null>(null)

  const [searchInput, setSearchInput] = useState(initialSearch)
  const [categoryId, setCategoryId] = useState(initialCategoryId)
  const [brandId, setBrandId] = useState(initialBrandId)
  const [status, setStatus] = useState(initialStatus)
  const [stockStatus, setStockStatus] = useState(initialStockStatus)
  const [minPrice, setMinPrice] = useState(initialMinPrice)
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice)

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const applyFilters = useCallback((overrides: Partial<{
    q: string; category: string; brand: string; status: string;
    stock: string; minPrice: string; maxPrice: string;
  }> = {}, pageTo = 1) => {
    const next = {
      q: overrides.q !== undefined ? overrides.q : searchInput,
      category: overrides.category !== undefined ? overrides.category : categoryId,
      brand: overrides.brand !== undefined ? overrides.brand : brandId,
      status: overrides.status !== undefined ? overrides.status : status,
      stock: overrides.stock !== undefined ? overrides.stock : stockStatus,
      minPrice: overrides.minPrice !== undefined ? overrides.minPrice : minPrice,
      maxPrice: overrides.maxPrice !== undefined ? overrides.maxPrice : maxPrice,
    }
    router.push(buildQuery(next, pageTo))
  }, [searchInput, categoryId, brandId, status, stockStatus, minPrice, maxPrice, router])

  const debouncedSearch = useCallback((value: string) => {
    setSearchInput(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      applyFilters({ q: value }, 1)
    }, 300)
  }, [applyFilters])

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  const clearFilters = useCallback(() => {
    setSearchInput("")
    setCategoryId("")
    setBrandId("")
    setStatus("all")
    setStockStatus("")
    setMinPrice("")
    setMaxPrice("")
    router.push("/admin/products")
  }, [router])

  const hasActiveFilters = initialSearch || initialCategoryId || initialBrandId ||
    (initialStatus && initialStatus !== "all") || initialStockStatus || initialMinPrice || initialMaxPrice

  const goToPage = (p: number) => {
    applyFilters({}, p)
  }

  const selectProduct = useCallback((product: ProductRow) => {
    setSelectedProduct(product)
  }, [])

  const [createOpen, setCreateOpen] = useState(false)
  const createSlugManuallyEdited = useRef(false)

  const createForm = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: { name: "", slug: "", brandId: null, isActive: true },
  })

  const resetNewForm = () => {
    createForm.reset({ name: "", slug: "", brandId: null, isActive: true })
    createSlugManuallyEdited.current = false
  }

  const handleCreate = () => {
    createForm.handleSubmit(async (values) => {
      const name = values.name
      const slug = values.slug
      const brandIdVal = values.brandId || null
      startTransition(async () => {
        try {
          const result = await createProduct({ name, slug, brandId: brandIdVal })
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
    name: string; slug: string; currency: string; brandId: string | null;
    isActive: boolean; isFeatured: boolean; tags: string[];
    categoryIds: string[]; description: string | null;
    features: string | null; moreInformation: string | null;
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
          <Button onClick={() => { resetNewForm(); setCreateOpen(true) }}>
            <PlusIcon data-icon="inline-start" />
            Add product
          </Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Card>
            <CardContent className="flex flex-col gap-3 p-3">
              <div className="relative">
                <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchInput}
                  onChange={(e) => debouncedSearch(e.target.value)}
                  placeholder="Search products..."
                  className="pl-9"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Select value={categoryId || "all"} onValueChange={(v) => { setCategoryId(v === "all" ? "" : v); applyFilters({ category: v === "all" ? "" : v }, 1) }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All categories</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={brandId || "all"} onValueChange={(v) => { setBrandId(v === "all" ? "" : v); applyFilters({ brand: v === "all" ? "" : v }, 1) }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Brand" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All brands</SelectItem>
                    {brands.map((b) => (
                      <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Select value={status || "all"} onValueChange={(v) => { setStatus(v); applyFilters({ status: v }, 1) }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={stockStatus || "all"} onValueChange={(v) => { setStockStatus(v === "all" ? "" : v); applyFilters({ stock: v === "all" ? "" : v }, 1) }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Stock" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="in_stock">In stock</SelectItem>
                    <SelectItem value="out_of_stock">Out of stock</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  type="number"
                  placeholder="Min price"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") applyFilters({ minPrice: (e.target as HTMLInputElement).value }, 1) }}
                  onBlur={(e) => { if (e.target.value !== initialMinPrice) applyFilters({ minPrice: e.target.value }, 1) }}
                  min="0"
                  step="0.01"
                />
                <Input
                  type="number"
                  placeholder="Max price"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") applyFilters({ maxPrice: (e.target as HTMLInputElement).value }, 1) }}
                  onBlur={(e) => { if (e.target.value !== initialMaxPrice) applyFilters({ maxPrice: e.target.value }, 1) }}
                  min="0"
                  step="0.01"
                />
              </div>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" className="w-full gap-1.5 text-muted-foreground" onClick={clearFilters}>
                  <XIcon className="size-3.5" />
                  Clear filters
                </Button>
              )}
            </CardContent>
          </Card>

          <ProductList
            products={products}
            selectedId={selectedProduct?.id ?? null}
            onSelect={selectProduct}
            total={total}
          />
          <Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />
        </div>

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
              <Button variant="outline" onClick={() => setCreateOpen(false)}>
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
