"use client"

import { useRef, useState, useTransition, useEffect, type ChangeEvent } from "react"
import {
  ImagePlusIcon,
  PackageIcon,
  Link2Icon,
  CheckIcon,
  Trash2Icon,
  PlusIcon,
  GripVerticalIcon,
  PencilIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form"
import { RichTextEditor } from "@/components/ui/rich-text-editor"
import { ConfirmDeleteDialog } from "@/components/admin/confirm-delete-dialog"
import {
  uploadProductImage,
  createVariant,
  updateVariant,
  deleteVariant,
  createProductImage,
  deleteProductImage,
  updateProductImageVariant,
  getFullProductById,
} from "@/actions/products"
import { variantSchema, attributesToFormValues, formValuesToAttributes } from "@/validation"
import type { ProductRow } from "@/db/query/products"
import type { BrandRow } from "@/db/query/brands"
import type { CategoryFlat } from "@/db/query/category"
import { cn } from "@/lib/utils"

type VariantFormValues = z.infer<typeof variantSchema>

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}

type ProductEditorPanelProps = {
  product: ProductRow
  brands: BrandRow[]
  categories: CategoryFlat[]
  onSave: (values: {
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
  }) => void
  onDelete: () => void
  saving: boolean
  deleting: boolean
}

export function ProductEditorPanel({
  product,
  brands,
  categories,
  onSave,
  onDelete,
  saving,
  deleting,
}: ProductEditorPanelProps) {
  const slugManuallyEdited = useRef(false)

  const [name, setName] = useState(product.name)
  const [slug, setSlug] = useState(product.slug)
  const [currency, setCurrency] = useState(product.currency)
  const [brandId, setBrandId] = useState(product.brandId ?? "")
  const [isActive, setIsActive] = useState(product.isActive)
  const [isFeatured, setIsFeatured] = useState(product.isFeatured)
  const [tags, setTags] = useState(product.tags.join(", "))
  const [categoryIds, setCategoryIds] = useState<string[]>([])

  // Variants state
  const [variants, setVariants] = useState<
    { id: string; name: string; shortDescription: string | null; sku: string | null; price: string; salePrice: string | null; weight: string | null; stockQuantity: number; sortOrder: number; isActive: boolean; attributes: Record<string, string> }[]
  >([])
  const [editingVariant, setEditingVariant] = useState<string | null>(null)
  const [newVariantOpen, setNewVariantOpen] = useState(false)

  // Product content state
  const [description, setDescription] = useState<string | null>(null)
  const [features, setFeatures] = useState<string | null>(null)
  const [moreInformation, setMoreInformation] = useState<string | null>(null)

  const addForm = useForm<VariantFormValues>({
    resolver: zodResolver(variantSchema),
    defaultValues: {
      name: "",
      sku: null,
      price: "",
      salePrice: null,
      stockQuantity: 0,
      weight: null,
      shortDescription: null,
    },
  })

  const editForm = useForm<VariantFormValues>({
    resolver: zodResolver(variantSchema),
    defaultValues: {
      name: "",
      sku: null,
      price: "",
      salePrice: null,
      stockQuantity: 0,
      weight: null,
      shortDescription: null,
    },
  })

  // Attribute rows for add variant form
  const [addAttributeRows, setAddAttributeRows] = useState<{ key: string; value: string }[]>([])
  // Attribute rows for inline edit form
  const [editAttributeRows, setEditAttributeRows] = useState<{ key: string; value: string }[]>([])

  // Images state
  const [images, setImages] = useState<{ id: string; url: string; alt: string | null; sortOrder: number; isPrimary: boolean; variantId: string | null }[]>([])
  const [productLoaded, setProductLoaded] = useState(false)

  useEffect(() => {
    slugManuallyEdited.current = slug !== slugify(name)
  }, [product.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    async function loadFullProduct() {
      try {
        const full = await getFullProductById(product.id)
        if (full) {
          setVariants(full.variants)
          setImages(full.images)
          setCategoryIds(full.categories.map((c) => c.id))
          setDescription((full as { description?: string | null }).description ?? null)
          setFeatures((full as { features?: string | null }).features ?? null)
          setMoreInformation((full as { moreInformation?: string | null }).moreInformation ?? null)
        }
      } catch { /* ignore */ }
      setProductLoaded(true)
    }
    loadFullProduct()
  }, [product.id])

  const handleSave = () => {
    onSave({
      name,
      slug,
      currency,
      brandId: brandId || null,
      isActive,
      isFeatured,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      categoryIds,
      description,
      features,
      moreInformation,
    })
  }

  const toggleCategory = (id: string) => {
    setCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    )
  }

  const [, startTransition] = useTransition()

  // Variant handlers
  const handleAddVariant = addForm.handleSubmit(async (data) => {
    startTransition(async () => {
      try {
        const result = await createVariant(product.id, {
          ...data,
          stockQuantity: data.stockQuantity ?? 0,
          attributes: formValuesToAttributes(addAttributeRows),
        })
        if (result.success) {
          toast.success("Variant added")
          setVariants((prev) => [...prev, result.variant!])
          setNewVariantOpen(false)
          addForm.reset()
          setAddAttributeRows([])
        } else {
          toast.error(result.message || "Could not create variant")
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not create variant")
      }
    })
  })

  const handleSaveVariant = (id: string) => {
    editForm.handleSubmit(async (data) => {
      startTransition(async () => {
        try {
          const result = await updateVariant(id, { ...data, attributes: formValuesToAttributes(editAttributeRows) })
          if (result.success) {
            toast.success("Variant updated")
            setEditingVariant(null)
            editForm.reset()
            setEditAttributeRows([])
          } else {
            toast.error(result.message || "Could not update variant")
          }
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Could not update variant")
        }
      })
    })()
  }

  const handleDeleteVariant = (id: string) => {
    startTransition(async () => {
      try {
        const result = await deleteVariant(id)
        if (result.success) {
          toast.success("Variant deleted")
          setVariants((prev) => prev.filter((v) => v.id !== id))
        } else {
          toast.error(result.message || "Could not delete variant")
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not delete variant")
      }
    })
  }

  // Image handlers
  const handleImageUpload = async (file: File) => {
    startTransition(async () => {
      try {
        const uploadResult = await uploadProductImage(file, null)
        if (!uploadResult.success) {
          toast.error("error" in uploadResult ? uploadResult.error : uploadResult.message)
          return
        }

        const imageResult = await createProductImage(
          product.id,
          uploadResult.url,
          images.length === 0,
        )

        if (imageResult.success) {
          toast.success("Image uploaded — save to persist")
          setImages((prev) => [...prev, imageResult.image!])
        } else {
          toast.error(imageResult.message || "Could not save image record")
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not upload image")
      }
    })
  }

  const handleDeleteImage = (id: string) => {
    startTransition(async () => {
      try {
        const result = await deleteProductImage(id)
        if (result.success) {
          toast.success("Image deleted")
          setImages((prev) => prev.filter((img) => img.id !== id))
        } else {
          toast.error(result.message || "Could not delete image")
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not delete image")
      }
    })
  }

  const handleSetPrimary = (id: string) => {
    setImages((prev) => prev.map((img) => ({ ...img, isPrimary: img.id === id })))
  }

  return (
    <Card>
      <CardHeader className="border-b border-border">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base">Product details</CardTitle>
            <p className="text-sm text-muted-foreground">
              Update the product info, variants, images, and settings.
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-6 p-4">
        {/* Basic Info */}
        <section>
          <h3 className="mb-3 text-sm font-semibold text-foreground">Basic information</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-2">
              <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                <PackageIcon className="size-4 text-muted-foreground" />
                Name
              </span>
              <Input value={name} onChange={(e) => { setName(e.target.value); if (!slugManuallyEdited.current) setSlug(slugify(e.target.value)) }} />
            </label>
            <label className="flex flex-col gap-2">
              <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Link2Icon className="size-4 text-muted-foreground" />
                Slug
              </span>
              <Input value={slug} onChange={(e) => { slugManuallyEdited.current = true; setSlug(slugify(e.target.value)) }} />
            </label>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium text-foreground">Brand</span>
              <Select value={brandId} onValueChange={setBrandId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select brand" />
                </SelectTrigger>
                <SelectContent>
                  {brands.map((b) => (
                    <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium text-foreground">Currency</span>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="INR">INR (₹)</SelectItem>
                  <SelectItem value="USD">USD ($)</SelectItem>
                  <SelectItem value="NPR">NPR (रु)</SelectItem>
                  <SelectItem value="EUR">EUR (€)</SelectItem>
                  <SelectItem value="GBP">GBP (£)</SelectItem>
                </SelectContent>
              </Select>
            </label>
          </div>
        </section>

        <Separator />

        {/* Categories */}
        <section>
          <h3 className="mb-3 text-sm font-semibold text-foreground">Categories</h3>
          <div className="flex flex-wrap gap-2">
            {categories.length === 0 ? (
              <p className="text-sm text-muted-foreground">No categories available.</p>
            ) : (
              categories
                .filter((c) => !c.parentId)
                .map((cat) => (
                  <div key={cat.id} className="flex flex-col gap-1">
                    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/30">
                      <input
                        type="checkbox"
                        checked={categoryIds.includes(cat.id)}
                        onChange={() => toggleCategory(cat.id)}
                        className="size-4 accent-primary"
                      />
                      {cat.name}
                    </label>
                    <div className="ml-4 flex flex-col gap-1">
                      {categories
                        .filter((c) => c.parentId === cat.id)
                        .map((sub) => (
                          <label key={sub.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-xs hover:bg-muted/30">
                            <input
                              type="checkbox"
                              checked={categoryIds.includes(sub.id)}
                              onChange={() => toggleCategory(sub.id)}
                              className="size-3.5 accent-primary"
                            />
                            {sub.name}
                          </label>
                        ))}
                    </div>
                  </div>
                ))
            )}
          </div>
        </section>

        <Separator />

        {/* Product content */}
        <section>
          <h3 className="mb-3 text-sm font-semibold text-foreground">Product content</h3>
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium text-foreground">Description</span>
              <RichTextEditor value={description ?? ""} onChange={(html) => setDescription(html || null)} placeholder="Main product description..." />
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium text-foreground">Key Features</span>
              <RichTextEditor value={features ?? ""} onChange={(html) => setFeatures(html || null)} placeholder="Key features of the product..." />
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium text-foreground">More Information</span>
              <RichTextEditor value={moreInformation ?? ""} onChange={(html) => setMoreInformation(html || null)} placeholder="Additional product details..." />
            </label>
          </div>
        </section>

        <Separator />

        {/* Variants */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Variants</h3>
            <Button size="sm" variant="outline" onClick={() => setNewVariantOpen(true)}>
              <PlusIcon data-icon="inline-start" />
              Add variant
            </Button>
          </div>

          {newVariantOpen && (
            <Form {...addForm}>
              <Card className="mb-4 border-primary/50">
                <CardContent className="flex flex-col gap-3 p-4">
                  <div className="grid gap-3 md:grid-cols-2">
                    <FormField name="name" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="e.g. 150ml" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField name="sku" render={({ field }) => (
                      <FormItem>
                        <FormLabel>SKU</FormLabel>
                        <FormControl>
                          <Input value={field.value ?? ""} onChange={(e) => field.onChange(e.target.value || null)} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField name="price" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Price</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="0.00" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField name="salePrice" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Sale price</FormLabel>
                        <FormControl>
                          <Input value={field.value ?? ""} onChange={(e) => field.onChange(e.target.value || null)} placeholder="0.00" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField name="stockQuantity" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Stock</FormLabel>
                        <FormControl>
                          <Input value={field.value ?? 0} onChange={(e) => field.onChange(e.target.value === "" ? 0 : Number(e.target.value))} placeholder="0" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField name="weight" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Weight</FormLabel>
                        <FormControl>
                          <Input value={field.value ?? ""} onChange={(e) => field.onChange(e.target.value || null)} placeholder="e.g. 1.5" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField name="shortDescription" render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Short description</FormLabel>
                        <FormControl>
                          <Textarea value={field.value ?? ""} onChange={(e) => field.onChange(e.target.value || null)} className="min-h-16" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  {/* Attributes builder */}
                  <div className="space-y-2 mb-4">
                    <Label>Attributes</Label>
                    <div className="space-y-1.5">
                      {addAttributeRows.map((row, i) => (
                        <div key={i} className="flex gap-2 items-start">
                          <Input
                            placeholder="Key (e.g. Size)"
                            value={row.key}
                            onChange={(e) => {
                              const next = [...addAttributeRows]; next[i] = { ...next[i], key: e.target.value }; setAddAttributeRows(next)
                            }}
                          />
                          <Input
                            placeholder="Value (e.g. Large)"
                            value={row.value}
                            onChange={(e) => {
                              const next = [...addAttributeRows]; next[i] = { ...next[i], value: e.target.value }; setAddAttributeRows(next)
                            }}
                          />
                          <Button type="button" size="icon" variant="ghost" className="shrink-0" onClick={() => setAddAttributeRows(addAttributeRows.filter((_, j) => j !== i))}>
                            <XIcon className="size-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                    <Button type="button" size="sm" variant="outline" onClick={() => setAddAttributeRows([...addAttributeRows, { key: "", value: "" }])}>
                      <PlusIcon className="size-3.5 mr-1" /> Add attribute
                    </Button>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleAddVariant}>Add</Button>
                    <Button size="sm" variant="outline" onClick={() => { setNewVariantOpen(false); addForm.reset(); setAddAttributeRows([]) }}>Cancel</Button>
                  </div>
                </CardContent>
              </Card>
            </Form>
          )}

          {variants.length === 0 ? (
            <p className="text-sm text-muted-foreground">No variants yet. Add a variant with pricing and stock.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {variants.map((variant) => (
                <div
                  key={variant.id}
                  className="flex items-center gap-3 rounded-lg border border-border px-3 py-2"
                >
                  <GripVerticalIcon className="size-4 shrink-0 text-muted-foreground/30" />
                  {editingVariant === variant.id ? (
                    <Form {...editForm}>
                      <div className="flex-1">
                        <Card className="border-primary/50">
                          <CardContent className="flex flex-col gap-3 p-4">
                            <div className="grid gap-3 md:grid-cols-2">
                              <FormField name="name" render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Name</FormLabel>
                                  <FormControl>
                                    <Input {...field} placeholder="e.g. 150ml" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )} />
                              <FormField name="sku" render={({ field }) => (
                                <FormItem>
                                  <FormLabel>SKU</FormLabel>
                                  <FormControl>
                                    <Input value={field.value ?? ""} onChange={(e) => field.onChange(e.target.value || null)} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )} />
                              <FormField name="price" render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Price</FormLabel>
                                  <FormControl>
                                    <Input {...field} placeholder="0.00" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )} />
                              <FormField name="salePrice" render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Sale price</FormLabel>
                                  <FormControl>
                                    <Input value={field.value ?? ""} onChange={(e) => field.onChange(e.target.value || null)} placeholder="0.00" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )} />
                              <FormField name="stockQuantity" render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Stock</FormLabel>
                                  <FormControl>
                                    <Input value={field.value ?? 0} onChange={(e) => field.onChange(e.target.value === "" ? 0 : Number(e.target.value))} placeholder="0" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )} />
                              <FormField name="weight" render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Weight</FormLabel>
                                  <FormControl>
                                    <Input value={field.value ?? ""} onChange={(e) => field.onChange(e.target.value || null)} placeholder="e.g. 1.5" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )} />
                              <FormField name="shortDescription" render={({ field }) => (
                                <FormItem className="md:col-span-2">
                                  <FormLabel>Short description</FormLabel>
                                  <FormControl>
                                    <Textarea value={field.value ?? ""} onChange={(e) => field.onChange(e.target.value || null)} className="min-h-16" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )} />
                              </div>
                            {/* Attributes builder */}
                            <div className="space-y-2 mb-4">
                              <Label>Attributes</Label>
                              <div className="space-y-1.5">
                                {editAttributeRows.map((row, i) => (
                                  <div key={i} className="flex gap-2 items-start">
                                    <Input
                                      placeholder="Key (e.g. Size)"
                                      value={row.key}
                                      onChange={(e) => {
                                        const next = [...editAttributeRows]; next[i] = { ...next[i], key: e.target.value }; setEditAttributeRows(next)
                                      }}
                                    />
                                    <Input
                                      placeholder="Value (e.g. Large)"
                                      value={row.value}
                                      onChange={(e) => {
                                        const next = [...editAttributeRows]; next[i] = { ...next[i], value: e.target.value }; setEditAttributeRows(next)
                                      }}
                                    />
                                    <Button type="button" size="icon" variant="ghost" className="shrink-0" onClick={() => setEditAttributeRows(editAttributeRows.filter((_, j) => j !== i))}>
                                      <XIcon className="size-4" />
                                    </Button>
                                  </div>
                                ))}
                              </div>
                              <Button type="button" size="sm" variant="outline" onClick={() => setEditAttributeRows([...editAttributeRows, { key: "", value: "" }])}>
                                <PlusIcon className="size-3.5 mr-1" /> Add attribute
                              </Button>
                            </div>
                            <div className="flex gap-2">
                              <Button size="sm" onClick={() => handleSaveVariant(variant.id)}>Save</Button>
                              <Button size="sm" variant="outline" onClick={() => { setEditingVariant(null); editForm.reset(); setEditAttributeRows([]) }}>Cancel</Button>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    </Form>
                  ) : (
                    <>
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-medium text-foreground">{variant.name}</span>
                        <span className="ml-2 text-xs text-muted-foreground">
                          {variant.sku && `SKU: ${variant.sku} · `}
                          {` ${currency === "INR" ? "₹" : currency === "USD" ? "$" : currency === "NPR" ? "रु" : currency === "EUR" ? "€" : "£"}${variant.price}`}
                          {variant.salePrice && <span className="line-through ml-1">{` ${currency === "INR" ? "₹" : currency === "USD" ? "$" : currency === "NPR" ? "रु" : currency === "EUR" ? "€" : "£"}${variant.salePrice}`}</span>}
                          {variant.weight && ` · Wt: ${variant.weight}`}
                          {` · Stock: ${variant.stockQuantity}`}
                          {variant.attributes && Object.keys(variant.attributes).length > 0 && ` · ${Object.entries(variant.attributes).map(([k, v]) => `${k}: ${v}`).join(", ")}`}
                        </span>
                      </div>
                      <Button size="icon" variant="ghost" onClick={() => { editForm.reset(variant); setEditAttributeRows(attributesToFormValues(variant.attributes)); setEditingVariant(variant.id) }}>
                        <PencilIcon className="size-3.5" />
                      </Button>
                      <ConfirmDeleteDialog onConfirm={() => handleDeleteVariant(variant.id)} itemLabel="variant">
                        <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive">
                          <Trash2Icon className="size-3.5" />
                        </Button>
                      </ConfirmDeleteDialog>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <Separator />

        {/* Images */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Images</h3>
            <ImageUploadButton onUpload={handleImageUpload} />
          </div>

          {images.length === 0 ? (
            <p className="text-sm text-muted-foreground">No images yet. Upload a product image.</p>
          ) : (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {images.map((img) => (
                <div key={img.id} className="flex flex-col gap-1.5">
                  <div
                    className={cn(
                      "group relative aspect-square overflow-hidden rounded-lg border",
                      img.isPrimary ? "border-primary ring-1 ring-primary" : "border-border",
                    )}
                  >
                    <img
                      src={img.url}
                      alt={img.alt ?? ""}
                      className="size-full object-cover"
                    />
                    <div className="absolute inset-0 flex items-end justify-center gap-1 bg-foreground/0 p-1 transition-all group-hover:bg-foreground/40">
                      {!img.isPrimary && (
                        <Button
                          size="icon"
                          variant="secondary"
                          className="size-6 opacity-0 transition-opacity group-hover:opacity-100"
                          onClick={() => handleSetPrimary(img.id)}
                          title="Set as primary"
                        >
                          <CheckIcon className="size-3" />
                        </Button>
                      )}
                      <ConfirmDeleteDialog onConfirm={() => handleDeleteImage(img.id)} itemLabel="image">
                        <Button
                          size="icon"
                          variant="destructive"
                          className="size-6 opacity-0 transition-opacity group-hover:opacity-100"
                        >
                          <Trash2Icon className="size-3" />
                        </Button>
                      </ConfirmDeleteDialog>
                    </div>
                    {img.isPrimary && (
                      <span className="absolute left-1 top-1 rounded-md bg-primary px-1.5 py-0.5 text-[9px] font-semibold text-primary-foreground">
                        Primary
                      </span>
                    )}
                  </div>
                  <Select
                    value={img.variantId ?? ""}
                    onValueChange={(value) => {
                      const variantId = value || null
                      setImages((prev) =>
                        prev.map((i) => (i.id === img.id ? { ...i, variantId } : i)),
                      )
                      startTransition(async () => {
                        const result = await updateProductImageVariant(img.id, variantId)
                        if (!result.success) {
                          toast.error(result.message || "Could not update variant link")
                        }
                      })
                    }}
                  >
                    <SelectTrigger className="h-7 text-xs">
                      <SelectValue placeholder="All variants" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All variants</SelectItem>
                      {variants.map((v) => (
                        <SelectItem key={v.id} value={v.id}>
                          {v.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          )}
        </section>

        <Separator />

        {/* Tags */}
        <section>
          <h3 className="mb-3 text-sm font-semibold text-foreground">Tags</h3>
          <label className="flex flex-col gap-2">
            <span className="text-xs text-muted-foreground">
              Comma-separated tags (e.g. Non-Veg, Grain Free, Puppy, Prescription)
            </span>
            <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Non-Veg, Grain Free, Puppy" />
          </label>
        </section>

        <Separator />

        {/* Settings */}
        <section>
          <h3 className="mb-3 text-sm font-semibold text-foreground">Settings</h3>
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-3 rounded-lg border border-border p-3">
              <div className="flex flex-1 flex-col gap-0.5">
                <span className="text-sm font-medium text-foreground">Active</span>
                <span className="text-xs text-muted-foreground">Hidden products won&apos;t appear on the storefront.</span>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </label>
            <label className="flex items-center gap-3 rounded-lg border border-border p-3">
              <div className="flex flex-1 flex-col gap-0.5">
                <span className="text-sm font-medium text-foreground">Featured</span>
                <span className="text-xs text-muted-foreground">Featured products appear in spotlight sections.</span>
              </div>
              <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
            </label>
          </div>
        </section>

        <Separator />

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={handleSave} disabled={saving || !productLoaded}>
            <CheckIcon data-icon="inline-start" />
            {!productLoaded ? "Loading..." : saving ? "Saving..." : "Save changes"}
          </Button>
          <ConfirmDeleteDialog onConfirm={onDelete} itemLabel="product">
            <Button variant="ghost" type="button" disabled={deleting} className="text-destructive hover:text-destructive">
              <Trash2Icon data-icon="inline-start" />
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </ConfirmDeleteDialog>
        </div>
      </CardContent>
    </Card>
  )
}

type ImageUploadButtonProps = {
  onUpload: (file: File) => void
}

function ImageUploadButton({ onUpload }: ImageUploadButtonProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [, startTransition] = useTransition()

  const handlePickFile = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    startTransition(() => {
      onUpload(file)
    })

    event.target.value = ""
  }

  return (
    <>
      <Button size="sm" variant="outline" onClick={handlePickFile}>
        <ImagePlusIcon data-icon="inline-start" />
        Upload image
      </Button>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />
    </>
  )
}
