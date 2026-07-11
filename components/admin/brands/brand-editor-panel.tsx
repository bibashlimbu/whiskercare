"use client"

import { useRef, useState, useTransition, useEffect, type ChangeEvent } from "react"
import { ImagePlusIcon, LayersIcon, Link2Icon, GlobeIcon, Loader2Icon, CheckIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { ConfirmDeleteDialog } from "@/components/admin/confirm-delete-dialog"
import { uploadBrandLogo } from "@/actions/brands"
import { deleteUploadedFile } from "@/actions/upload"
import { brandSchema } from "@/validation"
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form"
import type { BrandRow } from "@/db/query/brands"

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

type BrandEditorPanelProps = {
  brand: BrandRow
  onSave: (values: BrandFormValues) => void
  onDelete: () => void
  saving: boolean
  deleting: boolean
}

export function BrandEditorPanel({
  brand,
  onSave,
  onDelete,
  saving,
  deleting,
}: BrandEditorPanelProps) {
  const slugManuallyEdited = useRef(false)

  const form = useForm<BrandFormValues>({
    resolver: zodResolver(brandSchema),
    defaultValues: {
      name: brand.name,
      slug: brand.slug,
      description: brand.description ?? "",
      logo: brand.logo ?? "",
      website: brand.website ?? "",
      isActive: brand.isActive,
      showOnHome: brand.showOnHome,
    },
  })

  useEffect(() => {
    slugManuallyEdited.current = brand.slug !== slugify(brand.name)
    form.reset({
      name: brand.name,
      slug: brand.slug,
      description: brand.description ?? "",
      logo: brand.logo ?? "",
      website: brand.website ?? "",
      isActive: brand.isActive,
      showOnHome: brand.showOnHome,
    })
  }, [brand.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = () => {
    form.handleSubmit((values) => {
      onSave(values)
    })()
  }

  return (
    <Form {...form}>
      <Card>
        <CardHeader className="border-b border-border">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-base">Brand details</CardTitle>
              <p className="text-sm text-muted-foreground">
                Update the name, logo, website, and visibility for this brand.
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-5 p-4">
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <LayersIcon className="size-4 text-muted-foreground" />
                    Name
                  </FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      onChange={(e) => {
                        field.onChange(e)
                        if (!slugManuallyEdited.current) {
                          form.setValue("slug", slugify(e.target.value))
                        }
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="slug"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Link2Icon className="size-4 text-muted-foreground" />
                    Slug
                  </FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      onChange={(e) => {
                        slugManuallyEdited.current = true
                        field.onChange(slugify(e.target.value))
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea {...field} value={field.value ?? ""} className="min-h-24" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Separator />

          <BrandLogoField
            value={form.watch("logo") ?? ""}
            onChange={(value) => form.setValue("logo", value)}
          />

          <FormField
            control={form.control}
            name="website"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  <GlobeIcon className="size-4 text-muted-foreground" />
                  Website
                </FormLabel>
                <FormControl>
                  <Input {...field} value={field.value ?? ""} placeholder="https://example.com" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <FormItem>
                <label className="flex items-center gap-3 rounded-lg border border-border p-3">
                  <div className="flex flex-1 flex-col gap-0.5">
                    <span className="text-sm font-medium text-foreground">Active</span>
                    <span className="text-xs text-muted-foreground">
                      Hidden brands won&apos;t appear on the storefront.
                    </span>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </label>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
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

          <Separator />

          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={handleSave} disabled={saving}>
              <CheckIcon data-icon="inline-start" />
              {saving ? "Saving..." : "Save changes"}
            </Button>
            <ConfirmDeleteDialog onConfirm={onDelete} itemLabel="brand">
              <Button variant="ghost" type="button" disabled={deleting} className="text-destructive hover:text-destructive">
                <Trash2Icon data-icon="inline-start" />
                {deleting ? "Deleting..." : "Delete"}
              </Button>
            </ConfirmDeleteDialog>
          </div>
        </CardContent>
      </Card>
    </Form>
  )
}

type BrandLogoFieldProps = {
  value: string
  onChange: (value: string) => void
}

function BrandLogoField({ value, onChange }: BrandLogoFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isPending, startTransition] = useTransition()
  const [selectedFileName, setSelectedFileName] = useState("")

  const handlePickFile = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setSelectedFileName(file.name)

    startTransition(async () => {
      try {
        const result = await uploadBrandLogo(file, value || null)

        if (!result.success) {
          toast.error("error" in result ? result.error : result.message)
          return
        }

        onChange(result.url)
        toast.success("Logo uploaded — save to persist")
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not upload logo")
      } finally {
        event.target.value = ""
        setSelectedFileName("")
      }
    })
  }

  const clearValue = () => {
    const oldUrl = value
    onChange("")
    if (oldUrl) {
      startTransition(() => deleteUploadedFile(oldUrl))
    }
    toast.success("Logo removed")
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="flex items-center gap-2 text-sm font-medium text-foreground">
        <ImagePlusIcon className="size-4 text-muted-foreground" />
        Brand logo
      </span>
      <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" onClick={handlePickFile} disabled={isPending}>
            {isPending ? <Loader2Icon className="size-4 animate-spin" /> : <ImagePlusIcon data-icon="inline-start" />}
            Upload logo
          </Button>
          <Button type="button" variant="ghost" onClick={clearValue} disabled={isPending || !value}>
            <Trash2Icon data-icon="inline-start" />
            Remove
          </Button>
        </div>
        <Input value={value} readOnly placeholder="No logo selected" />
        <div className="text-xs text-muted-foreground">
          {selectedFileName ? `Uploading ${selectedFileName}` : value || "Choose a file to set the brand logo."}
        </div>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  )
}
