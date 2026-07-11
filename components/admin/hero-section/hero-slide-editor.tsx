"use client"

import { useEffect } from "react"
import { CheckIcon, Link2Icon, PanelTopIcon, TypeIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form"
import type { HeroSlide } from "@/types"
import { ConfirmDeleteDialog } from "@/components/admin/confirm-delete-dialog"
import { HeroImageUploadField } from "./hero-image-upload-field"
import { HeroSlideBadge } from "./hero-slide-badge"
import { heroCarouselSlideSchema } from "@/validation"

const formatDatetimeLocal = (value: string | null) => {
  if (!value) return ""

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""

  const pad = (num: number) => String(num).padStart(2, "0")
  const year = date.getFullYear()
  const month = pad(date.getMonth() + 1)
  const day = pad(date.getDate())
  const hours = pad(date.getHours())
  const minutes = pad(date.getMinutes())

  return `${year}-${month}-${day}T${hours}:${minutes}`
}

export function HeroSlideEditor({
  slide,
  onChange,
  onSave,
  onDuplicate,
  onDelete,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
}: {
  slide: HeroSlide
  onChange: (field: keyof HeroSlide, value: string) => void
  onSave: () => void
  onDuplicate: () => void
  onDelete: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  canMoveUp: boolean
  canMoveDown: boolean
}) {
  const form = useForm({
    resolver: zodResolver(heroCarouselSlideSchema),
    defaultValues: {
      title: slide.title,
      subtitle: slide.subtitle || "",
      eyebrow: slide.eyebrow || "",
      ctaLabel: slide.ctaLabel || "",
      href: slide.href || "",
      desktopImage: slide.desktopImage || "",
      mobileImage: slide.mobileImage || "",
      status: slide.status || "draft",
      publishAt: slide.publishAt || "",
      sortOrder: slide.order,
    },
  })

  useEffect(() => {
    form.reset({
      title: slide.title,
      subtitle: slide.subtitle || "",
      eyebrow: slide.eyebrow || "",
      ctaLabel: slide.ctaLabel || "",
      href: slide.href || "",
      desktopImage: slide.desktopImage || "",
      mobileImage: slide.mobileImage || "",
      status: slide.status || "draft",
      publishAt: slide.publishAt || "",
      sortOrder: slide.order,
    })
  }, [slide, form])

  const handleSubmit = () => {
    form.handleSubmit((values) => {
      if (values.title !== slide.title) onChange("title", values.title)
      if (values.subtitle !== slide.subtitle) onChange("subtitle", values.subtitle!)
      if (values.eyebrow !== slide.eyebrow) onChange("eyebrow", values.eyebrow!)
      if (values.ctaLabel !== slide.ctaLabel) onChange("ctaLabel", values.ctaLabel!)
      if (values.href !== slide.href) onChange("href", values.href!)
      if (values.desktopImage !== slide.desktopImage) onChange("desktopImage", values.desktopImage)
      if (values.mobileImage !== slide.mobileImage) onChange("mobileImage", values.mobileImage!)
      if (values.status !== slide.status) onChange("status", values.status!)
      if (values.publishAt !== slide.publishAt) onChange("publishAt", values.publishAt!)
      if (values.sortOrder !== slide.order) onChange("order", String(values.sortOrder))
      onSave()
    })()
  }

  return (
    <Form {...form}>
      <Card>
        <CardHeader className="border-b border-border">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-base">Slide details</CardTitle>
              <p className="text-sm text-muted-foreground">Update the copy, links, and image references for this slide.</p>
            </div>
            <HeroSlideBadge status={slide.status} />
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-5 p-4">
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <TypeIcon className="size-4 text-muted-foreground" />
                    Slide title
                  </FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="subtitle"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <PanelTopIcon className="size-4 text-muted-foreground" />
                    Subtitle
                  </FormLabel>
                  <FormControl>
                    <Textarea {...field} className="min-h-28" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Status</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose status" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {form.watch("status") === "scheduled" ? (
            <FormField
              control={form.control}
              name="publishAt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Publish at</FormLabel>
                  <FormControl>
                    <Input
                      type="datetime-local"
                      value={formatDatetimeLocal(field.value || null)}
                      onChange={(e) => field.onChange(e.target.value)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              control={form.control}
              name="href"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Link2Icon className="size-4 text-muted-foreground" />
                    Destination URL
                  </FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="ctaLabel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <CheckIcon className="size-4 text-muted-foreground" />
                    CTA label
                  </FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <Separator />

          <div className="grid gap-4 md:grid-cols-2">
            <HeroImageUploadField
              label="Desktop image"
              value={form.watch("desktopImage")}
              subfolder="hero"
              onChange={(value) => form.setValue("desktopImage", value)}
            />
            <HeroImageUploadField
              label="Mobile image"
              value={form.watch("mobileImage")}
              subfolder="hero"
              onChange={(value) => form.setValue("mobileImage", value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={handleSubmit}>Save changes</Button>
            <Button variant="outline" onClick={onDuplicate}>Duplicate slide</Button>
            <ConfirmDeleteDialog onConfirm={onDelete} itemLabel="slide">
              <Button variant="ghost" type="button">
                Delete
              </Button>
            </ConfirmDeleteDialog>
            <div className="ml-auto flex items-center gap-2">
              <Button variant="outline" onClick={onMoveUp} disabled={!canMoveUp}>Move up</Button>
              <Button variant="outline" onClick={onMoveDown} disabled={!canMoveDown}>Move down</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </Form>
  )
}