"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  CheckIcon,
  Trash2Icon,
  PlusIcon,
  XIcon,
  PencilIcon,
  CalendarClockIcon,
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { ConfirmDeleteDialog } from "@/components/admin/confirm-delete-dialog"
import { ImageUploadField } from "@/components/admin/image-upload-field"
import { uploadImageAction } from "@/actions/upload"
import {
  updateProvider,
  deleteProvider,
  assignServiceToProvider,
  unassignServiceFromProvider,
  createAvailabilityTemplate,
  updateAvailabilityTemplate,
  deleteAvailabilityTemplate,
  createAvailabilityOverride,
  updateAvailabilityOverride,
  deleteAvailabilityOverride,
  triggerSlotGeneration,
  reconcileSlotsForProviderAction,
  createProviderBlackout,
  deleteProviderBlackout,
} from "@/actions/services"
import { providerSchema, availabilityTemplateSchema, availabilityOverrideSchema, blackoutSchema, formatZodError } from "@/validation"
import { AssignmentPickerDialog } from "@/components/admin/services/assignment-picker-dialog"
import type {
  ProviderRow,
  ServiceRow,
  AvailabilityTemplateRow,
  BookingSlotRow,
  ProviderBlackoutRow,
  AvailabilityOverrideRow,
} from "@/db/query/services"

const DAY_LABELS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
]

type TemplateFormValues = {
  dayOfWeek: number
  startTime: string
  endTime: string
  slotDurationMinutes: number
  validFrom: string
  validUntil: string
}

type OverrideFormValues = {
  date: string
  startTime: string
  endTime: string
  slotDurationMinutes: number
  note: string
}

type Props = {
  provider: ProviderRow
  services: ServiceRow[]
  assignedServiceIds: string[]
  templates: AvailabilityTemplateRow[]
  openSlots: BookingSlotRow[]
  blackouts: ProviderBlackoutRow[]
  overrides: AvailabilityOverrideRow[]
  onSaved: () => void
  onDeleted: () => void
}

export function ProviderEditorPanel({
  provider,
  services,
  assignedServiceIds,
  templates,
  openSlots,
  blackouts,
  overrides,
  onSaved,
  onDeleted,
}: Props) {
  const router = useRouter()
  const [saving, startSavingTransition] = useTransition()
  const [servicePickerOpen, setServicePickerOpen] = useState(false)

  const [templateDialogOpen, setTemplateDialogOpen] = useState(false)
  const [editingTemplate, setEditingTemplate] =
    useState<AvailabilityTemplateRow | null>(null)
  const [deleteTemplateTarget, setDeleteTemplateTarget] =
    useState<AvailabilityTemplateRow | null>(null)
  const [templateForm, setTemplateForm] = useState<TemplateFormValues>({
    dayOfWeek: 1,
    startTime: "09:00",
    endTime: "17:00",
    slotDurationMinutes: 30,
    validFrom: "",
    validUntil: "",
  })
  const [templateSaving, setTemplateSaving] = useState(false)

  const [generating, setGenerating] = useState(false)

  const [templateWarningCount, setTemplateWarningCount] = useState(0)
  const [reconciling, setReconciling] = useState(false)
  const [reconcileDialogOpen, setReconcileDialogOpen] = useState(false)
  const [reconcileResult, setReconcileResult] = useState<{
    removed: number
    added: number
    staleBookedSlots: Array<{
      bookingId: string
      slotId: string
      startsAt: string
      endsAt: string
      customerName: string
    }>
  } | null>(null)

  const [blackoutDialogOpen, setBlackoutDialogOpen] = useState(false)
  const [blackoutForm, setBlackoutForm] = useState({
    startDate: "",
    endDate: "",
    reason: "",
  })
  const [blackoutSaving, setBlackoutSaving] = useState(false)
  const [deleteBlackoutTarget, setDeleteBlackoutTarget] =
    useState<ProviderBlackoutRow | null>(null)

  const [overrideDialogOpen, setOverrideDialogOpen] = useState(false)
  const [editingOverride, setEditingOverride] =
    useState<AvailabilityOverrideRow | null>(null)
  const [overrideForm, setOverrideForm] = useState<OverrideFormValues>({
    date: "",
    startTime: "09:00",
    endTime: "17:00",
    slotDurationMinutes: 30,
    note: "",
  })
  const [overrideSaving, setOverrideSaving] = useState(false)
  const [deleteOverrideTarget, setDeleteOverrideTarget] =
    useState<AvailabilityOverrideRow | null>(null)

  const form = useForm({
    resolver: zodResolver(providerSchema),
    defaultValues: {
      name: provider.name,
      bio: provider.bio ?? "",
      photoUrl: provider.photoUrl ?? "",
      isActive: provider.isActive,
    },
  })

  const handleSubmit = form.handleSubmit(async (values) => {
    startSavingTransition(async () => {
      const result = await updateProvider(provider.id, {
        ...values,
        bio: values.bio || null,
        photoUrl: values.photoUrl || null,
      })
      if (result.success) {
        toast.success("Provider updated")
        onSaved()
      } else {
        toast.error(result.message)
      }
    })
  })

  const handleDelete = async () => {
    const result = await deleteProvider(provider.id)
    if (result.success) {
      toast.success("Provider deleted")
      onDeleted()
    } else {
      toast.error(result.message)
    }
  }

  const handleToggleActive = async (checked: boolean) => {
    const result = await updateProvider(provider.id, { isActive: checked })
    if (result.success) {
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  const handleToggleService = async (serviceId: string) => {
    const isAssigned = assignedServiceIds.includes(serviceId)
    const action = isAssigned
      ? unassignServiceFromProvider
      : assignServiceToProvider
    const result = await action(provider.id, serviceId)
    if (result.success) {
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  const openTemplateDialog = (template?: AvailabilityTemplateRow) => {
    if (template) {
      setEditingTemplate(template)
      setTemplateForm({
        dayOfWeek: template.dayOfWeek,
        startTime: template.startTime,
        endTime: template.endTime,
        slotDurationMinutes: template.slotDurationMinutes,
        validFrom: template.validFrom ?? "",
        validUntil: template.validUntil ?? "",
      })
      const warnCount = openSlots.filter((s) => {
        const d = new Date(s.startsAt)
        return d.getDay() === template.dayOfWeek
      }).length
      setTemplateWarningCount(warnCount)
    } else {
      setEditingTemplate(null)
      setTemplateForm({
        dayOfWeek: 1,
        startTime: "09:00",
        endTime: "17:00",
        slotDurationMinutes: 30,
        validFrom: "",
        validUntil: "",
      })
      setTemplateWarningCount(0)
    }
    setTemplateDialogOpen(true)
  }

  const handleSaveTemplate = async () => {
    setTemplateSaving(true)

    const payload = {
      providerId: provider.id,
      ...templateForm,
      validFrom: templateForm.validFrom || null,
      validUntil: templateForm.validUntil || null,
    }

    const parsed = availabilityTemplateSchema.safeParse(payload)
    if (!parsed.success) {
      toast.error(formatZodError(parsed.error))
      setTemplateSaving(false)
      return
    }

    const result = editingTemplate
      ? await updateAvailabilityTemplate(editingTemplate.id, {
          dayOfWeek: templateForm.dayOfWeek,
          startTime: templateForm.startTime,
          endTime: templateForm.endTime,
          slotDurationMinutes: templateForm.slotDurationMinutes,
          validFrom: templateForm.validFrom || null,
          validUntil: templateForm.validUntil || null,
        })
      : await createAvailabilityTemplate(payload)

    setTemplateSaving(false)

    if (result.success) {
      toast.success(editingTemplate ? "Template updated" : "Template created")
      setTemplateDialogOpen(false)
      setEditingTemplate(null)
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  const handleDeleteTemplate = async () => {
    if (!deleteTemplateTarget) return
    const result = await deleteAvailabilityTemplate(deleteTemplateTarget.id)
    if (result.success) {
      toast.success("Template deleted")
      setDeleteTemplateTarget(null)
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  const openOverrideDialog = (override?: AvailabilityOverrideRow) => {
    if (override) {
      setEditingOverride(override)
      setOverrideForm({
        date: override.date,
        startTime: override.startTime,
        endTime: override.endTime,
        slotDurationMinutes: override.slotDurationMinutes,
        note: override.note ?? "",
      })
    } else {
      setEditingOverride(null)
      setOverrideForm({
        date: "",
        startTime: "09:00",
        endTime: "17:00",
        slotDurationMinutes: 30,
        note: "",
      })
    }
    setOverrideDialogOpen(true)
  }

  const handleSaveOverride = async () => {
    setOverrideSaving(true)

    const payload = {
      providerId: provider.id,
      ...overrideForm,
      note: overrideForm.note || null,
    }

    const parsed = availabilityOverrideSchema.safeParse(payload)
    if (!parsed.success) {
      toast.error(formatZodError(parsed.error))
      setOverrideSaving(false)
      return
    }

    const result = editingOverride
      ? await updateAvailabilityOverride(editingOverride.id, {
          date: overrideForm.date,
          startTime: overrideForm.startTime,
          endTime: overrideForm.endTime,
          slotDurationMinutes: overrideForm.slotDurationMinutes,
          note: overrideForm.note || null,
        })
      : await createAvailabilityOverride(payload)

    setOverrideSaving(false)

    if (result.success) {
      toast.success(editingOverride ? "Override updated" : "Override added")
      setOverrideDialogOpen(false)
      setEditingOverride(null)
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  const handleDeleteOverride = async () => {
    if (!deleteOverrideTarget) return
    const result = await deleteAvailabilityOverride(deleteOverrideTarget.id)
    if (result.success) {
      toast.success("Override deleted")
      setDeleteOverrideTarget(null)
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  const handleGenerateSlots = async () => {
    setGenerating(true)
    const result = await triggerSlotGeneration(provider.id)
    setGenerating(false)
    if (result.success) {
      const generated = result.results[0]?.generatedCount ?? 0
      toast.success(
        generated > 0
          ? `Generated ${generated} slot${generated !== 1 ? "s" : ""}`
          : "No new slots to generate",
      )
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  const handleReconcile = async () => {
    setReconciling(true)
    setReconcileDialogOpen(false)
    const result = await reconcileSlotsForProviderAction(provider.id)
    setReconciling(false)
    if (result.success) {
      setReconcileResult({
        removed: result.removed,
        added: result.added,
        staleBookedSlots: result.staleBookedSlots.map((s) => ({
          ...s,
          startsAt: new Date(s.startsAt).toLocaleString(),
          endsAt: new Date(s.endsAt).toLocaleString(),
        })),
      })
      if (result.staleBookedSlots.length === 0) {
        toast.success(
          result.removed > 0 || result.added > 0
            ? `Removed ${result.removed} outdated slot${result.removed !== 1 ? "s" : ""}, added ${result.added} new slot${result.added !== 1 ? "s" : ""}`
            : "No changes needed — slots are up to date",
        )
      }
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  const handleSaveBlackout = async () => {
    setBlackoutSaving(true)
    const payload = {
      providerId: provider.id,
      startDate: blackoutForm.startDate,
      endDate: blackoutForm.endDate,
      reason: blackoutForm.reason || null,
    }
    const parsed = blackoutSchema.safeParse(payload)
    if (!parsed.success) {
      toast.error(formatZodError(parsed.error))
      setBlackoutSaving(false)
      return
    }
    const result = await createProviderBlackout(payload)
    setBlackoutSaving(false)
    if (result.success) {
      toast.success(
        result.affectedSlots > 0
          ? `Blackout added (${result.affectedSlots} slot${result.affectedSlots !== 1 ? "s" : ""} blocked)`
          : "Blackout added",
      )
      setBlackoutDialogOpen(false)
      setBlackoutForm({ startDate: "", endDate: "", reason: "" })
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  const handleDeleteBlackout = async () => {
    if (!deleteBlackoutTarget) return
    const result = await deleteProviderBlackout(deleteBlackoutTarget.id)
    if (result.success) {
      toast.success(
        result.unblockedSlots > 0
          ? `Blackout removed (${result.unblockedSlots} slot${result.unblockedSlots !== 1 ? "s" : ""} unblocked)`
          : "Blackout removed",
      )
      setDeleteBlackoutTarget(null)
      router.refresh()
    } else {
      toast.error(result.message)
    }
  }

  const assignedServices = services.filter((s) =>
    assignedServiceIds.includes(s.id),
  )

  const sortedTemplates = [...templates].sort(
    (a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime),
  )

  return (
    <Card>
      <CardHeader className="border-b border-border px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base">{provider.name}</CardTitle>
            <CardDescription>
              {assignedServices.length} assigned service{assignedServices.length !== 1 ? "s" : ""} · {templates.length} template{templates.length !== 1 ? "s" : ""} · {overrides.length} one-off{overrides.length !== 1 ? "s" : ""}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <ConfirmDeleteDialog
              onConfirm={handleDelete}
              itemLabel={provider.name}
            >
              <Button variant="ghost" size="icon" className="text-destructive">
                <Trash2Icon className="size-4" />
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
                name="photoUrl"
                render={({ field }) => (
                  <ImageUploadField
                    label="Photo"
                    value={field.value ?? ""}
                    subfolder="providers"
                    uploadAction={uploadImageAction}
                    onChange={field.onChange}
                  />
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="bio"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bio</FormLabel>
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

            <div className="rounded-lg border border-border p-3">
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-foreground">
                    Active
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {provider.isActive ? "Visible for booking" : "Not available for booking"}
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

        {/* Assigned Services */}
        <div className="mt-6 border-t border-border pt-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-foreground">
              Assigned Services ({assignedServices.length})
            </h3>
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => setServicePickerOpen(true)}
            >
              <PlusIcon className="size-3.5" />
              Add service
            </Button>
          </div>
          {assignedServices.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No services assigned yet
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {assignedServices.map((s) => (
                <Badge
                  key={s.id}
                  variant="secondary"
                  className="gap-1 pr-1"
                >
                  {s.name}
                  <button
                    type="button"
                    onClick={() => handleToggleService(s.id)}
                    className="ml-0.5 rounded-full p-0.5 hover:bg-muted"
                  >
                    <XIcon className="size-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* Availability Templates */}
        <div className="mt-6 border-t border-border pt-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-foreground">
              Availability Templates ({templates.length})
            </h3>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={handleGenerateSlots}
                disabled={generating}
              >
                <CalendarClockIcon className="size-3.5" />
                {generating ? "Generating..." : "Generate slots"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => setReconcileDialogOpen(true)}
                disabled={reconciling}
              >
                {reconciling ? "Reconciling..." : "Reconcile slots"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => openTemplateDialog()}
              >
                <PlusIcon className="size-3.5" />
                Add template
              </Button>
            </div>
          </div>
          {sortedTemplates.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No availability templates yet. Add one to define when this provider is available.
            </p>
          ) : (
            <div className="rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                      Day
                    </th>
                    <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                      Time
                    </th>
                    <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                      Slot
                    </th>
                    <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                      Status
                    </th>
                    <th className="px-3 py-2 text-right font-medium text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedTemplates.map((t) => (
                    <tr
                      key={t.id}
                      className="border-b border-border last:border-0"
                    >
                      <td className="px-3 py-2 font-medium text-foreground">
                        {DAY_LABELS[t.dayOfWeek]}
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {t.startTime}–{t.endTime}
                        {(t.validFrom || t.validUntil) && (
                          <div className="text-xs text-muted-foreground/70">
                            {t.validFrom && t.validUntil
                              ? `${t.validFrom} – ${t.validUntil}`
                              : t.validFrom
                                ? `From ${t.validFrom}`
                                : `Until ${t.validUntil}`}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {t.slotDurationMinutes} min
                      </td>
                      <td className="px-3 py-2">
                        {t.isActive ? (
                          <Badge variant="default" className="text-xs">
                            Active
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs">
                            Inactive
                          </Badge>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            onClick={() => openTemplateDialog(t)}
                          >
                            <PencilIcon className="size-3.5" />
                          </Button>
                          <ConfirmDeleteDialog
                            onConfirm={handleDeleteTemplate}
                            itemLabel="availability template"
                          >
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-7 text-destructive"
                              onClick={() => setDeleteTemplateTarget(t)}
                            >
                              <Trash2Icon className="size-3.5" />
                            </Button>
                          </ConfirmDeleteDialog>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Open Slots Preview */}
        <div className="mt-6 border-t border-border pt-5">
          <h3 className="mb-3 text-sm font-medium text-foreground">
            Open Slots ({openSlots.length})
          </h3>
          {openSlots.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No open slots generated yet. Add a template and click
              &quot;Generate slots&quot;.
            </p>
          ) : (
            <div className="flex max-h-56 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-border p-3">
              {openSlots.map((slot) => (
                <span
                  key={slot.id}
                  className="rounded-md bg-muted px-2 py-1 text-xs text-foreground"
                  title={`${slot.startsAt.toLocaleTimeString()} – ${slot.endsAt.toLocaleTimeString()}`}
                >
                  {slot.startsAt.toLocaleString([], {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Provider Blackouts */}
        <div className="mt-6 border-t border-border pt-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-medium text-foreground">
              Blackout Periods ({blackouts.length})
            </h3>
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => {
                setBlackoutForm({ startDate: "", endDate: "", reason: "" })
                setBlackoutDialogOpen(true)
              }}
            >
              <PlusIcon className="size-3.5" />
              Add blackout
            </Button>
          </div>
          {blackouts.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No blackout periods. Add one to block slots on holidays or time
              off.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {blackouts.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-sm font-medium text-foreground">
                      {b.startDate} → {b.endDate}
                    </span>
                    {b.reason ? (
                      <span className="truncate text-xs text-muted-foreground">
                        {b.reason}
                      </span>
                    ) : null}
                  </div>
                  <ConfirmDeleteDialog
                    onConfirm={handleDeleteBlackout}
                    itemLabel="blackout period"
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-destructive"
                      onClick={() => setDeleteBlackoutTarget(b)}
                    >
                      <Trash2Icon className="size-3.5" />
                    </Button>
                  </ConfirmDeleteDialog>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* One-Off Dates (Overrides) */}
        <div className="mt-6 border-t border-border pt-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-medium text-foreground">
              One-Off Dates ({overrides.length})
            </h3>
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => openOverrideDialog()}
            >
              <PlusIcon className="size-3.5" />
              Add one-off date
            </Button>
          </div>
          {overrides.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No one-off dates. Add one to create extra slots on specific dates.
            </p>
          ) : (
            <div className="rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                      Date
                    </th>
                    <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                      Time
                    </th>
                    <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                      Slot
                    </th>
                    <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                      Note
                    </th>
                    <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                      Status
                    </th>
                    <th className="px-3 py-2 text-right font-medium text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[...overrides]
                    .sort((a, b) =>
                      a.date.localeCompare(b.date) ||
                      a.startTime.localeCompare(b.startTime),
                    )
                    .map((o) => (
                      <tr
                        key={o.id}
                        className="border-b border-border last:border-0"
                      >
                        <td className="px-3 py-2 font-medium text-foreground">
                          {o.date}
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">
                          {o.startTime}–{o.endTime}
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">
                          {o.slotDurationMinutes} min
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">
                          {o.note ?? "—"}
                        </td>
                        <td className="px-3 py-2">
                          {o.isActive ? (
                            <Badge variant="default" className="text-xs">
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs">
                              Inactive
                            </Badge>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-7"
                              onClick={() => openOverrideDialog(o)}
                            >
                              <PencilIcon className="size-3.5" />
                            </Button>
                            <ConfirmDeleteDialog
                              onConfirm={handleDeleteOverride}
                              itemLabel="one-off date"
                            >
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-7 text-destructive"
                                onClick={() => setDeleteOverrideTarget(o)}
                              >
                                <Trash2Icon className="size-3.5" />
                              </Button>
                            </ConfirmDeleteDialog>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </CardContent>

      {/* Service Picker */}
      <AssignmentPickerDialog
        open={servicePickerOpen}
        onOpenChange={setServicePickerOpen}
        items={services.map((s) => ({
          id: s.id,
          name: s.name,
          subtitle: `${s.durationMinutes} min · ₹${Number(s.price).toFixed(2)}`,
        }))}
        selectedIds={new Set(assignedServiceIds)}
        onToggle={handleToggleService}
        title="Assign service"
        description="Select services this provider can perform."
      />

      {/* Template Dialog */}
      <Dialog
        open={templateDialogOpen}
        onOpenChange={setTemplateDialogOpen}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingTemplate ? "Edit Template" : "Add Template"}
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-foreground">
                Day of Week
              </label>
              <Select
                value={String(templateForm.dayOfWeek)}
                onValueChange={(v) =>
                  setTemplateForm((prev) => ({
                    ...prev,
                    dayOfWeek: Number(v),
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DAY_LABELS.map((label, i) => (
                    <SelectItem key={i} value={String(i)}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">
                  Start Time
                </label>
                <Input
                  type="time"
                  value={templateForm.startTime}
                  onChange={(e) =>
                    setTemplateForm((prev) => ({
                      ...prev,
                      startTime: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">
                  End Time
                </label>
                <Input
                  type="time"
                  value={templateForm.endTime}
                  onChange={(e) =>
                    setTemplateForm((prev) => ({
                      ...prev,
                      endTime: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-foreground">
                Slot Duration (minutes)
              </label>
              <Input
                type="number"
                min="5"
                step="5"
                value={templateForm.slotDurationMinutes}
                onChange={(e) =>
                  setTemplateForm((prev) => ({
                    ...prev,
                    slotDurationMinutes: Number(e.target.value),
                  }))
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">
                  Valid From
                </label>
                <Input
                  type="date"
                  value={templateForm.validFrom}
                  onChange={(e) =>
                    setTemplateForm((prev) => ({
                      ...prev,
                      validFrom: e.target.value,
                    }))
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Optional. Leave empty for no start limit.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">
                  Valid Until
                </label>
                <Input
                  type="date"
                  value={templateForm.validUntil}
                  onChange={(e) =>
                    setTemplateForm((prev) => ({
                      ...prev,
                      validUntil: e.target.value,
                    }))
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Optional. Leave empty for no end limit.
                </p>
              </div>
            </div>
          </div>
          {editingTemplate &&
            templateWarningCount > 0 &&
            (templateForm.dayOfWeek !== editingTemplate.dayOfWeek ||
              templateForm.startTime !== editingTemplate.startTime ||
              templateForm.endTime !== editingTemplate.endTime ||
              templateForm.slotDurationMinutes !==
                editingTemplate.slotDurationMinutes) && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                You have {templateWarningCount} upcoming unbooked slot
                {templateWarningCount !== 1 ? "s" : ""} generated from the
                current version of this template. Saving these changes won&apos;t
                automatically update them — you&apos;ll need to run
                &quot;Reconcile slots&quot; afterward to bring them in line
                with the new schedule.
              </div>
            )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setTemplateDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveTemplate}
              disabled={templateSaving}
            >
              {templateSaving ? "Saving..." : "Save template"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reconcile Confirm */}
      <Dialog open={reconcileDialogOpen} onOpenChange={setReconcileDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reconcile Slots</DialogTitle>
            <DialogDescription>
              This will remove upcoming unbooked slots that no longer match your
              current schedule, and generate fresh ones. Booked appointments are
              never affected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReconcileDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleReconcile} disabled={reconciling}>
              {reconciling ? "Reconciling..." : "Reconcile"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reconcile Result */}
      {reconcileResult && (
        <div className="mt-4 flex flex-col gap-3">
          <div className="rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
            {reconcileResult.removed > 0 || reconcileResult.added > 0
              ? `Removed ${reconcileResult.removed} outdated slot${reconcileResult.removed !== 1 ? "s" : ""}, added ${reconcileResult.added} new slot${reconcileResult.added !== 1 ? "s" : ""} matching your current schedule.`
              : "No changes needed — slots are up to date."}
          </div>
          {reconcileResult.staleBookedSlots.length > 0 && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
              <p className="font-medium text-destructive mb-2">
                {reconcileResult.staleBookedSlots.length} existing booking
                {reconcileResult.staleBookedSlots.length !== 1 ? "s" : ""} no
                longer match your current schedule and were left untouched.
                Review them:
              </p>
              <ul className="space-y-1">
                {reconcileResult.staleBookedSlots.map((b) => (
                  <li key={b.slotId} className="text-muted-foreground">
                    {b.customerName} — {b.startsAt}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Delete Template Confirm */}
      <ConfirmDeleteDialog
        onConfirm={handleDeleteTemplate}
        itemLabel="availability template"
      >
        <button
          ref={(el) => {
            if (deleteTemplateTarget && el) el.click()
          }}
          className="hidden"
        />
      </ConfirmDeleteDialog>

      {/* Blackout Dialog */}
      <Dialog open={blackoutDialogOpen} onOpenChange={setBlackoutDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Blackout Period</DialogTitle>
            <DialogDescription>
              Slots within this date range will be blocked (already-booked slots
              are left untouched).
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">
                  Start Date
                </label>
                <Input
                  type="date"
                  value={blackoutForm.startDate}
                  onChange={(e) =>
                    setBlackoutForm((prev) => ({
                      ...prev,
                      startDate: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">
                  End Date
                </label>
                <Input
                  type="date"
                  value={blackoutForm.endDate}
                  onChange={(e) =>
                    setBlackoutForm((prev) => ({
                      ...prev,
                      endDate: e.target.value,
                    }))
                  }
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-foreground">
                Reason (optional)
              </label>
              <Input
                value={blackoutForm.reason}
                onChange={(e) =>
                  setBlackoutForm((prev) => ({
                    ...prev,
                    reason: e.target.value,
                  }))
                }
                placeholder="e.g. Public holiday"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setBlackoutDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveBlackout}
              disabled={blackoutSaving}
            >
              {blackoutSaving ? "Saving..." : "Add blackout"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Blackout Confirm */}
      <ConfirmDeleteDialog
        onConfirm={handleDeleteBlackout}
        itemLabel="blackout period"
      >
        <button
          ref={(el) => {
            if (deleteBlackoutTarget && el) el.click()
          }}
          className="hidden"
        />
      </ConfirmDeleteDialog>

      {/* Override Dialog */}
      <Dialog open={overrideDialogOpen} onOpenChange={setOverrideDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingOverride ? "Edit One-Off Date" : "Add One-Off Date"}
            </DialogTitle>
            <DialogDescription>
              Add extra slots on a specific date. Blackout periods still apply.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-foreground">
                Date
              </label>
              <Input
                type="date"
                value={overrideForm.date}
                onChange={(e) =>
                  setOverrideForm((prev) => ({
                    ...prev,
                    date: e.target.value,
                  }))
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">
                  Start Time
                </label>
                <Input
                  type="time"
                  value={overrideForm.startTime}
                  onChange={(e) =>
                    setOverrideForm((prev) => ({
                      ...prev,
                      startTime: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">
                  End Time
                </label>
                <Input
                  type="time"
                  value={overrideForm.endTime}
                  onChange={(e) =>
                    setOverrideForm((prev) => ({
                      ...prev,
                      endTime: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-foreground">
                Slot Duration (minutes)
              </label>
              <Input
                type="number"
                min="5"
                step="5"
                value={overrideForm.slotDurationMinutes}
                onChange={(e) =>
                  setOverrideForm((prev) => ({
                    ...prev,
                    slotDurationMinutes: Number(e.target.value),
                  }))
                }
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-foreground">
                Note (optional)
              </label>
              <Input
                value={overrideForm.note}
                onChange={(e) =>
                  setOverrideForm((prev) => ({
                    ...prev,
                    note: e.target.value,
                  }))
                }
                placeholder="e.g. Special hours for event"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setOverrideDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveOverride}
              disabled={overrideSaving}
            >
              {overrideSaving ? "Saving..." : editingOverride ? "Update" : "Add override"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Override Confirm */}
      <ConfirmDeleteDialog
        onConfirm={handleDeleteOverride}
        itemLabel="one-off date"
      >
        <button
          ref={(el) => {
            if (deleteOverrideTarget && el) el.click()
          }}
          className="hidden"
        />
      </ConfirmDeleteDialog>

      {/* Delete Provider Confirm - handled inline in the card header */}

      {/* Service Picker - handled above */}
    </Card>
  )
}
