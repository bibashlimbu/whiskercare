"use client"

import { z } from "zod"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import type { ControllerRenderProps } from "react-hook-form"
import {
  getActiveFieldSet,
  generateAddressSchema,
  type AddressFieldDefinition,
} from "@/lib/addresses/field-sets"
import { DistrictSelect } from "@/components/shared/district-select"

const baseSchema = generateAddressSchema(getActiveFieldSet())
const schema = baseSchema.extend({
  label: z.string().trim().max(100).optional(),
})
type FormValues = z.infer<typeof schema>

export { schema as addressFormSchema }
export type { FormValues as AddressFormValues }

type Props = {
  form: ReturnType<typeof useForm<FormValues>>
  disabled?: boolean
  showLabel?: boolean
  showSaveToggle?: boolean
  saveChecked?: boolean
  onSaveChange?: (checked: boolean) => void
}

function renderField(def: AddressFieldDefinition, field: ControllerRenderProps, disabled?: boolean) {
  if (def.name === "district") {
    return (
      <DistrictSelect
        value={field.value}
        onChange={field.onChange}
        disabled={disabled}
      />
    )
  }
  if (def.type === "textarea") {
    return (
      <Textarea
        {...field}
        placeholder={def.label}
        rows={2}
        disabled={disabled}
      />
    )
  }
  return (
    <Input
      {...field}
      type={def.type === "email" ? "email" : "text"}
      placeholder={def.label}
      disabled={disabled}
    />
  )
}

export function extractAddressFields(values: FormValues): Record<string, string> {
  const { label, ...fields } = values
  void label
  return fields
}

export function useDynamicAddressForm(defaultValues?: Record<string, string>) {
  const fieldSet = getActiveFieldSet()
  const defaults: Record<string, string> = { label: "" }
  for (const f of fieldSet) {
    defaults[f.name] = ""
  }
  return useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { ...defaults, ...defaultValues },
  })
}

export function DynamicAddressForm({
  form,
  disabled,
  showLabel,
  showSaveToggle,
  saveChecked,
  onSaveChange,
}: Props) {
  const fieldSet = getActiveFieldSet()

  return (
    <Form {...form}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {showLabel && (
          <FormField
            control={form.control}
            name="label"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Label (optional)</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Home, Office, etc." disabled={disabled} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        {fieldSet.map((f) => (
          <FormField
            key={f.name}
            control={form.control}
            name={f.name}
            render={({ field }) => (
              <FormItem className={f.type === "textarea" ? "sm:col-span-2" : undefined}>
                <FormLabel>
                  {f.label}
                  {f.required ? " *" : ""}
                </FormLabel>
                <FormControl>
                  {renderField(f, field, disabled)}
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}

        {showSaveToggle && (
          <div className="flex items-center gap-3 sm:col-span-2">
            <Switch
              size="sm"
              checked={saveChecked}
              onCheckedChange={onSaveChange}
              disabled={disabled}
            />
            <span className="text-sm text-muted-foreground">
              Save this address for next time
            </span>
          </div>
        )}
      </div>
    </Form>
  )
}
