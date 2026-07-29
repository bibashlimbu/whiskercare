"use client"

import type { UseFormReturn } from "react-hook-form"
import type { z } from "zod"

import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form"
import { navItemSchema } from "@/validation"
import type { CategoryFlat } from "@/db/query/category"

type NavItemFormValues = z.infer<typeof navItemSchema>

type NavItemFormFieldsProps = {
  form: UseFormReturn<NavItemFormValues>
  categories: CategoryFlat[]
  isTopLevel: boolean
}

export function NavItemFormFields({
  form,
  categories,
  isTopLevel,
}: NavItemFormFieldsProps) {
  const linkType = form.watch("linkType")

  return (
    <>
      <FormField
        control={form.control}
        name="label"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Label</FormLabel>
            <FormControl>
              <Input {...field} placeholder="e.g. Dogs, Shop, Consult Vet" />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="linkType"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Link type</FormLabel>
            <Select value={field.value} onValueChange={(value) => {
              field.onChange(value)
              if (value === "category") {
                form.setValue("customUrl", null)
              } else {
                form.setValue("categoryId", null)
              }
            }}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="category">Category</SelectItem>
                <SelectItem value="page">Page</SelectItem>
                <SelectItem value="external">External URL</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />

      {linkType === "category" && (
        <FormField
          control={form.control}
          name="categoryId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select value={field.value ?? ""} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.parentId ? "\u00A0\u00A0\u00A0" : ""}{cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      )}

      {(linkType === "page" || linkType === "external") && (
        <FormField
          control={form.control}
          name="customUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>URL</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  value={field.value ?? ""}
                  placeholder={linkType === "external" ? "https://example.com" : "/consult-vet"}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      )}

      <FormField
        control={form.control}
        name="columnGroup"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Column group</FormLabel>
            <FormControl>
              <Input
                {...field}
                value={field.value ?? ""}
                placeholder="e.g. Food, Treats (groups children under a heading)"
              />
            </FormControl>
            <p className="text-xs text-muted-foreground">
              Children with the same column group appear under one headed column in the dropdown.
            </p>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="badge"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Badge</FormLabel>
            <FormControl>
              <Input
                {...field}
                value={field.value ?? ""}
                placeholder="e.g. NEW, SALE"
                maxLength={20}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {isTopLevel && (
        <FormField
          control={form.control}
          name="isActive"
          render={({ field }) => (
            <FormItem>
              <label className="flex items-center gap-3 rounded-lg border border-border p-3">
                <div className="flex flex-1 flex-col gap-0.5">
                  <span className="text-sm font-medium text-foreground">Active</span>
                  <span className="text-xs text-muted-foreground">
                    Hidden items won&apos;t appear in the storefront navigation.
                  </span>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
              </label>
            </FormItem>
          )}
        />
      )}
    </>
  )
}
