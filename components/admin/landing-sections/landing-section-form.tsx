"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowUpIcon, ArrowDownIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ProductPickerDialog } from "@/components/admin/product-picker-dialog"

type PickedProduct = {
  id: string
  name: string
  image: string | null
}

type LandingSectionFormProps = {
  defaultValues?: {
    title: string
    subtitle: string | null
    slug: string | null
    type: "manual" | "rule"
    displayMode: "grid" | "carousel"
    columns: number
    isActive: boolean
    productLimit: number
    productIds: string[]
    categoryId: string | null
    brandIds: string[]
    minDiscountPercent: number | null
    maxDiscountPercent: number | null
    sortBy: "discount" | "newest" | "best_selling" | "price_asc"
  }
  categories: { id: string; name: string }[]
  brands: { id: string; name: string }[]
  availableProducts: PickedProduct[]
  onSave: (data: {
    title: string
    subtitle: string | null
    slug: string | null
    type: "manual" | "rule"
    displayMode: "grid" | "carousel"
    columns: number
    isActive: boolean
    productLimit: number
    productIds: string[]
    categoryId: string | null
    brandIds: string[] | null
    minDiscountPercent: number | null
    maxDiscountPercent: number | null
    sortBy: "discount" | "newest" | "best_selling" | "price_asc"
  }) => Promise<{ success: boolean; message?: string }>
  isPending: boolean
  mode: "create" | "edit"
}

export function LandingSectionForm({
  defaultValues,
  categories,
  brands,
  availableProducts,
  onSave,
  isPending,
  mode,
}: LandingSectionFormProps) {
  const [title, setTitle] = useState(defaultValues?.title ?? "")
  const [subtitle, setSubtitle] = useState(defaultValues?.subtitle ?? "")
  const [slug, setSlug] = useState(defaultValues?.slug ?? "")
  const [type, setType] = useState<"manual" | "rule">(defaultValues?.type ?? "manual")
  const [displayMode, setDisplayMode] = useState<"grid" | "carousel">(defaultValues?.displayMode ?? "grid")
  const [columns, setColumns] = useState<number>(defaultValues?.columns ?? 5)
  const [isActive, setIsActive] = useState(defaultValues?.isActive ?? true)
  const [productLimit, setProductLimit] = useState(defaultValues?.productLimit ?? 8)
  const [productIds, setProductIds] = useState<string[]>(defaultValues?.productIds ?? [])
  const [categoryId, setCategoryId] = useState<string | null>(defaultValues?.categoryId ?? null)
  const [brandIds, setBrandIds] = useState<string[]>(defaultValues?.brandIds ?? [])
  const [minDiscountPercent, setMinDiscountPercent] = useState<number | null>(defaultValues?.minDiscountPercent ?? null)
  const [maxDiscountPercent, setMaxDiscountPercent] = useState<number | null>(defaultValues?.maxDiscountPercent ?? null)
  const [sortBy, setSortBy] = useState<"discount" | "newest" | "best_selling" | "price_asc">(defaultValues?.sortBy ?? "discount")
  const router = useRouter()
  const [pickerOpen, setPickerOpen] = useState(false)
  const [errors, setErrors] = useState<string | null>(null)

  const selectedProducts = productIds
    .map((id) => availableProducts.find((p) => p.id === id))
    .filter((p): p is PickedProduct => p !== undefined)
  const selectedProductIdsSet = new Set(productIds)

  const moveProduct = (index: number, direction: -1 | 1) => {
    const newIds = [...productIds]
    const target = index + direction
    if (target < 0 || target >= newIds.length) return
    ;[newIds[index], newIds[target]] = [newIds[target], newIds[index]]
    setProductIds(newIds)
  }

  const removeProduct = (index: number) => {
    setProductIds((prev) => prev.filter((_, i) => i !== index))
  }

  const toggleBrand = (id: string) => {
    setBrandIds((prev) =>
      prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id],
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors(null)

    if (!title.trim()) {
      setErrors("Title is required")
      return
    }

    if (type === "manual" && productIds.length === 0) {
      setErrors("At least one product must be selected for manual sections")
      return
    }

    const result = await onSave({
      title: title.trim(),
      subtitle: subtitle.trim() || null,
      slug: slug.trim() || null,
      type,
      displayMode,
      columns,
      isActive,
      productLimit,
      productIds,
      categoryId,
      brandIds,
      minDiscountPercent,
      maxDiscountPercent,
      sortBy,
    })

    if (result.success) {
      toast.success(mode === "create" ? "Section created" : "Section saved")
      router.push("/admin/landing-sections")
    } else {
      setErrors(result.message ?? "Failed to save")
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {errors && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errors}
        </div>
      )}

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="title">Title</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Best Sellers"
            required
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="subtitle">Subtitle (optional)</Label>
          <Input
            id="subtitle"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="e.g. Our most popular products this month"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="slug">Slug (optional)</Label>
          <Input
            id="slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="e.g. best-sellers"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="productLimit">Product limit</Label>
          <Input
            id="productLimit"
            type="number"
            min={1}
            max={50}
            value={productLimit}
            onChange={(e) => setProductLimit(Number(e.target.value))}
          />
        </div>

        <div className="flex items-center gap-3">
          <Switch id="isActive" checked={isActive} onCheckedChange={setIsActive} />
          <Label htmlFor="isActive">Active</Label>
        </div>

        <div className="flex flex-col gap-2">
          <Label>Layout</Label>
          <div className="flex gap-2">
            <Button
              type="button"
              variant={displayMode === "grid" ? "default" : "outline"}
              onClick={() => setDisplayMode("grid")}
            >
              Grid
            </Button>
            <Button
              type="button"
              variant={displayMode === "carousel" ? "default" : "outline"}
              onClick={() => setDisplayMode("carousel")}
            >
              Carousel
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="columns">Products per row</Label>
          <Select value={String(columns)} onValueChange={(v) => setColumns(Number(v))}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="3">3</SelectItem>
              <SelectItem value="4">4</SelectItem>
              <SelectItem value="5">5</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label>Section type</Label>
        <div className="flex gap-2">
          <Button
            type="button"
            variant={type === "manual" ? "default" : "outline"}
            onClick={() => setType("manual")}
          >
            Manual curation
          </Button>
          <Button
            type="button"
            variant={type === "rule" ? "default" : "outline"}
            onClick={() => setType("rule")}
          >
            Rule-based
          </Button>
        </div>
      </div>

      {type === "manual" ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <Label>Products</Label>
            <Button type="button" variant="outline" size="sm" onClick={() => setPickerOpen(true)}>
              <PlusIcon data-icon="inline-start" />
              Add products
            </Button>
          </div>

          {selectedProducts.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No products selected. Click &quot;Add products&quot; to curate this section.
            </p>
          ) : (
            <div className="rounded-lg border border-border">
              {selectedProducts.map((product, index) => (
                <div
                  key={product.id}
                  className="flex items-center gap-3 border-b border-border px-3 py-2 last:border-b-0"
                >
                  <div className="flex flex-col gap-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-6"
                      disabled={index === 0}
                      onClick={() => moveProduct(index, -1)}
                    >
                      <ArrowUpIcon className="size-3" />
                    </Button>
                    <span className="text-center text-xs text-muted-foreground">{index + 1}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-6"
                      disabled={index === selectedProducts.length - 1}
                      onClick={() => moveProduct(index, 1)}
                    >
                      <ArrowDownIcon className="size-3" />
                    </Button>
                  </div>
                  <div className="size-10 shrink-0 overflow-hidden rounded-md bg-muted">
                    {product.image ? (
                      <img src={product.image} alt={product.name} className="size-full object-cover" />
                    ) : (
                      <div className="flex size-full items-center justify-center text-muted-foreground/40 text-lg">
                        🐾
                      </div>
                    )}
                  </div>
                  <span className="flex-1 text-sm font-medium text-foreground">{product.name}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 text-destructive hover:text-destructive"
                    onClick={() => removeProduct(index)}
                  >
                    <Trash2Icon className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <ProductPickerDialog
            open={pickerOpen}
            onOpenChange={setPickerOpen}
            existingProductIds={selectedProductIdsSet}
            onSelect={(productId) => {
              setProductIds((prev) => [...prev, productId])
              setPickerOpen(false)
            }}
            title="Add product to section"
            description="Search and select a product to include in this section."
          />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="category">Category (optional)</Label>
            <Select
              value={categoryId ?? ""}
              onValueChange={(v) => setCategoryId(v || null)}
            >
              <SelectTrigger>
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label>
              Brands (optional)
              {brandIds.length > 0 && (
                <span className="ml-1 text-xs text-muted-foreground">
                  {brandIds.length} selected
                </span>
              )}
            </Label>
            {brands.length === 0 ? (
              <p className="text-xs text-muted-foreground">No brands available.</p>
            ) : (
              <ScrollArea className="h-44 rounded-lg border border-border p-2">
                <div className="flex flex-col gap-1">
                  {brands.map((brand) => {
                    const checked = brandIds.includes(brand.id)
                    return (
                      <label
                        key={brand.id}
                        className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-foreground hover:bg-muted"
                      >
                        <input
                          type="checkbox"
                          className="accent-primary size-4"
                          checked={checked}
                          onChange={() => toggleBrand(brand.id)}
                        />
                        {brand.name}
                      </label>
                    )
                  })}
                </div>
              </ScrollArea>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="minDiscount">Minimum discount (%)</Label>
            <Input
              id="minDiscount"
              type="number"
              min={0}
              max={100}
              value={minDiscountPercent ?? ""}
              onChange={(e) => setMinDiscountPercent(e.target.value ? Number(e.target.value) : null)}
              placeholder="e.g. 20"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="maxDiscount">Maximum discount (%)</Label>
            <Input
              id="maxDiscount"
              type="number"
              min={0}
              max={100}
              value={maxDiscountPercent ?? ""}
              onChange={(e) => setMaxDiscountPercent(e.target.value ? Number(e.target.value) : null)}
              placeholder="e.g. 40"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="sortBy">Sort by</Label>
            <Select value={sortBy} onValueChange={(v: "discount" | "newest" | "best_selling" | "price_asc") => setSortBy(v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="discount">Biggest discount</SelectItem>
                <SelectItem value="newest">Newest</SelectItem>
                <SelectItem value="best_selling">Best selling</SelectItem>
                <SelectItem value="price_asc">Price: Low to high</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      <div className="flex gap-3">
        <Button type="submit" disabled={isPending}>
          {mode === "create" ? "Create section" : "Save changes"}
        </Button>
      </div>
    </form>
  )
}
