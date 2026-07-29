"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  CheckIcon,
  PlusIcon,
  XIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Badge } from "@/components/ui/badge"
import { ConfirmDeleteDialog } from "@/components/admin/confirm-delete-dialog"
import {
  updateService,
  deleteService,
  assignServiceToProvider,
  unassignServiceFromProvider,
} from "@/actions/services"
import { serviceSchema } from "@/validation"
import { AssignmentPickerDialog } from "./assignment-picker-dialog"
import type { ServiceRow, ProviderRow } from "@/db/query/services"

type Props = {
  service: ServiceRow
  providers: ProviderRow[]
  assignedProviderIds: string[]
  onSaved: (service: ServiceRow) => void
  onDeleted: () => void
}

export function ServiceEditorPanel({
  service,
  providers,
  assignedProviderIds,
  onSaved,
  onDeleted,
}: Props) {
  const router = useRouter()
  const [saving, startSavingTransition] = useTransition()
  const [pickerOpen, setPickerOpen] = useState(false)

  const form = useForm({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      name: service.name,
      description: service.description ?? "",
      durationMinutes: service.durationMinutes,
      price: Number(service.price),
      deliveryMode: service.deliveryMode,
      paymentMode: service.paymentMode,
      isActive: service.isActive,
    },
  })

  const handleSubmit = form.handleSubmit(async (values) => {
    startSavingTransition(async () => {
      const result = await updateService(service.id, values)
      if (result.success) {
        toast.success("Service updated")
        onSaved(result.service!)
      } else {
        toast.error(result.message)
      }
    })
  })

  const handleDelete = async () => {
    const result = await deleteService(service.id)
    if (result.success) {
      toast.success("Service deleted")
      onDeleted()
    } else {
      toast.error(result.message)
    }
  }

  const handleToggleProvider = async (providerId: string) => {
    const isAssigned = assignedProviderIds.includes(providerId)
    const action = isAssigned
      ? unassignServiceFromProvider
      : assignServiceToProvider
    const result = await action(providerId, service.id)
    if (result.success) {
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  const handleToggleActive = async (checked: boolean) => {
    const result = await updateService(service.id, { isActive: checked })
    if (result.success) {
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  const assignedProviders = providers.filter((p) =>
    assignedProviderIds.includes(p.id),
  )

  return (
    <Card>
      <CardHeader className="border-b border-border px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base">{service.name}</CardTitle>
            <CardDescription>
              {service.durationMinutes} min · ₹{Number(service.price).toFixed(2)}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <ConfirmDeleteDialog
              onConfirm={handleDelete}
              itemLabel={service.name}
            >
              <Button variant="ghost" size="icon" className="text-destructive">
                <CheckIcon className="size-4 hidden" />
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-trash-2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
              </Button>
            </ConfirmDeleteDialog>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <Form {...form}>
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-5"
          >
            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="durationMinutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Duration (minutes)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Price (₹)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      {...field}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      className="min-h-20"
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="deliveryMode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Delivery Mode</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="in_person">In Person</SelectItem>
                        <SelectItem value="video">Video</SelectItem>
                        <SelectItem value="phone">Phone</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="paymentMode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Mode</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="upfront">Pay Upfront</SelectItem>
                        <SelectItem value="pay_later">Pay Later</SelectItem>
                        <SelectItem value="both">Both (customer chooses)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="rounded-lg border border-border p-3">
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-foreground">
                    Active
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {service.isActive ? "Visible to customers" : "Hidden from customers"}
                  </span>
                </div>
                <Switch
                  checked={form.watch("isActive")}
                  onCheckedChange={handleToggleActive}
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={saving || !form.formState.isDirty}
              className="gap-2"
            >
              {saving ? "Saving..." : <>
                <CheckIcon className="size-4" />
                Save changes
              </>}
            </Button>
          </form>
        </Form>

        <div className="mt-6 border-t border-border pt-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-foreground">
              Assigned Providers ({assignedProviders.length})
            </h3>
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => setPickerOpen(true)}
            >
              <PlusIcon className="size-3.5" />
              Add provider
            </Button>
          </div>
          {assignedProviders.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No providers assigned yet
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {assignedProviders.map((p) => (
                <Badge
                  key={p.id}
                  variant="secondary"
                  className="gap-1 pr-1"
                >
                  {p.name}
                  <button
                    type="button"
                    onClick={() => handleToggleProvider(p.id)}
                    className="ml-0.5 rounded-full p-0.5 hover:bg-muted"
                  >
                    <XIcon className="size-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>
      </CardContent>

      <AssignmentPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        items={providers.map((p) => ({
          id: p.id,
          name: p.name,
          subtitle: p.bio,
        }))}
        selectedIds={new Set(assignedProviderIds)}
        onToggle={handleToggleProvider}
        title="Assign provider"
        description="Select providers who can perform this service."
      />
    </Card>
  )
}
