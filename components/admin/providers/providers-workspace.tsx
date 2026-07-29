"use client"

import { useState, useEffect, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  PlusIcon,
  CircleCheckIcon,
  CircleXIcon,
  CalendarClockIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form"
import { ConfirmDeleteDialog } from "@/components/admin/confirm-delete-dialog"
import { ImageUploadField } from "@/components/admin/image-upload-field"
import { uploadImageAction } from "@/actions/upload"
import {
  createProvider,
  deleteProvider,
  triggerSlotGeneration,
} from "@/actions/services"
import { providerSchema } from "@/validation"
import type {
  ProviderRow,
  ServiceRow,
  AvailabilityTemplateRow,
  BookingSlotRow,
  ProviderBlackoutRow,
  AvailabilityOverrideRow,
} from "@/db/query/services"
import { ProviderEditorPanel } from "./provider-editor-panel"

type ProviderFormValues = z.input<typeof providerSchema>

type Props = {
  providers: ProviderRow[]
  services: ServiceRow[]
  details: Record<
    string,
    {
      assignedServiceIds: string[]
      templates: AvailabilityTemplateRow[]
      openSlots: BookingSlotRow[]
      blackouts: ProviderBlackoutRow[]
      overrides: AvailabilityOverrideRow[]
    }
  >
  lastRun: {
    ranAt: Date
    successCount: number
    failureCount: number
  } | null
  lastReminderRun: {
    ranAt: Date
    successCount: number
    failureCount: number
  } | null
}

export function ProvidersWorkspace({
  providers,
  services,
  details,
  lastRun,
  lastReminderRun,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  const createForm = useForm<ProviderFormValues>({
    resolver: zodResolver(providerSchema),
    defaultValues: {
      name: "",
      bio: "",
      photoUrl: "",
      isActive: true,
    },
  })

  const selectedProvider = providers.find((p) => p.id === selectedId) ?? null

  const resetCreateForm = () => {
    createForm.reset({
      name: "",
      bio: "",
      photoUrl: "",
      isActive: true,
    })
  }

  const handleCreate = () => {
    createForm.handleSubmit(async (values) => {
      startTransition(async () => {
        try {
          const result = await createProvider({
            ...values,
            bio: values.bio || null,
            photoUrl: values.photoUrl || null,
          })
          if (result.success && result.provider) {
            toast.success("Provider created")
            setSelectedId(result.provider.id)
            setCreateOpen(false)
            router.refresh()
          } else {
            const msg = "message" in result ? result.message : "Could not create provider"
            toast.error(msg)
          }
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Could not create provider")
        }
      })
    })()
  }

  const handleDeleteProvider = async (id: string) => {
    const result = await deleteProvider(id)
    if (result.success) {
      toast.success("Provider deleted")
      if (selectedId === id) setSelectedId(null)
      router.refresh()
    } else {
      const msg = "message" in result ? result.message : "Failed to delete"
      toast.error(msg)
    }
  }

  const handleGenerateAll = () => {
    startTransition(async () => {
      const result = await triggerSlotGeneration()
      if (result.success) {
        const total = result.results.reduce(
          (sum, r) => sum + r.generatedCount,
          0,
        )
        toast.success(
          total > 0
            ? `Generated ${total} slot${total !== 1 ? "s" : ""}`
            : "No new slots to generate",
        )
        router.refresh()
      } else {
        toast.error(result.message)
      }
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Providers
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage providers, service assignments, and availability
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={handleGenerateAll}
            disabled={isPending}
            className="gap-2"
          >
            <CalendarClockIcon className="size-4" />
            Generate slots
          </Button>
          <Button
            onClick={() => { resetCreateForm(); setCreateOpen(true) }}
            disabled={isPending}
            className="gap-2"
          >
            <PlusIcon className="size-4" />
            Add provider
          </Button>
        </div>
      </div>

      {mounted && lastRun && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            lastRun.failureCount > 0
              ? "border-destructive/30 bg-destructive/5 text-destructive"
              : "border-border bg-muted/30 text-muted-foreground"
          }`}
        >
          {lastRun.failureCount > 0
            ? `Last automatic run: ${lastRun.ranAt.toLocaleString()} — ${lastRun.failureCount} provider(s) failed. Check server logs.`
            : `Last automatic run: ${lastRun.ranAt.toLocaleString()} — ${lastRun.successCount} provider(s) succeeded.`}
        </div>
      )}
      {mounted && !lastRun && (
        <div className="rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          No automatic slot-generation runs yet.
        </div>
      )}

      {mounted && lastReminderRun && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            lastReminderRun.failureCount > 0
              ? "border-destructive/30 bg-destructive/5 text-destructive"
              : "border-border bg-muted/30 text-muted-foreground"
          }`}
        >
          {lastReminderRun.failureCount > 0
            ? `Reminder emails (last run ${lastReminderRun.ranAt.toLocaleString()}): ${lastReminderRun.failureCount} failed, ${lastReminderRun.successCount} sent. Check server logs.`
            : `Reminder emails (last run ${lastReminderRun.ranAt.toLocaleString()}): ${lastReminderRun.successCount} sent, ${lastReminderRun.successCount + lastReminderRun.failureCount} processed.`}
        </div>
      )}
      {mounted && !lastReminderRun && (
        <div className="rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          No appointment reminder runs yet.
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Card className="h-fit">
            <CardHeader className="border-b border-border px-4 py-3">
              <CardTitle className="flex items-center justify-between text-sm">
                <span>Providers</span>
                <span className="text-muted-foreground">
                  {providers.length} total
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="max-h-[60vh]">
                {providers.length === 0 ? (
                  <p className="p-4 text-center text-sm text-muted-foreground">
                    No providers yet
                  </p>
                ) : (
                  <div className="flex flex-col gap-1 p-2">
                    {providers.map((p) => {
                      const d = details[p.id]
                      const serviceCount = d?.assignedServiceIds.length ?? 0
                      return (
                        <div
                          key={p.id}
                          className={`group flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm transition-colors hover:bg-muted/30 ${
                            selectedId === p.id
                              ? "border-primary/50 bg-muted/50"
                              : "border-transparent"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedId(p.id)}
                            className="flex min-w-0 flex-1 flex-col gap-0.5 text-left"
                          >
                            <span className="truncate font-medium text-foreground">
                              {p.name}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {serviceCount} service{serviceCount !== 1 ? "s" : ""}
                            </span>
                          </button>
                          <div className="flex items-center gap-1">
                            {p.isActive ? (
                              <CircleCheckIcon className="size-3.5 shrink-0 text-primary" />
                            ) : (
                              <CircleXIcon className="size-3.5 shrink-0 text-muted-foreground/40" />
                            )}
                            <ConfirmDeleteDialog
                              onConfirm={() => handleDeleteProvider(p.id)}
                              itemLabel={p.name}
                            >
                              <button
                                type="button"
                                className="ml-1 rounded p-1 text-destructive opacity-0 transition-opacity hover:bg-destructive/10 group-hover:opacity-100"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
                              </button>
                            </ConfirmDeleteDialog>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          {selectedProvider ? (
            <ProviderEditorPanel
              key={selectedProvider.id}
              provider={selectedProvider}
              services={services}
              assignedServiceIds={details[selectedProvider.id]?.assignedServiceIds ?? []}
              templates={details[selectedProvider.id]?.templates ?? []}
              openSlots={details[selectedProvider.id]?.openSlots ?? []}
              blackouts={details[selectedProvider.id]?.blackouts ?? []}
              overrides={details[selectedProvider.id]?.overrides ?? []}
              onSaved={() => router.refresh()}
              onDeleted={() => {
                setSelectedId(null)
                router.refresh()
              }}
            />
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <p className="text-sm text-muted-foreground">
                  No provider selected
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <Form {...createForm}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>New provider</DialogTitle>
              <DialogDescription>
                Enter the details for the new provider.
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
                      <Input {...field} placeholder="e.g. Dr. Ananya Mehta" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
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
              <FormField
                control={createForm.control}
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
              <FormField
                control={createForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem>
                    <label className="flex items-center gap-3 rounded-lg border border-border p-3">
                      <div className="flex flex-1 flex-col gap-0.5">
                        <span className="text-sm font-medium text-foreground">Active</span>
                        <span className="text-xs text-muted-foreground">
                          Available for booking immediately after creation.
                        </span>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </label>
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
