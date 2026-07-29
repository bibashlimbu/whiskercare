"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  PlusIcon,
  CircleCheckIcon,
  CircleXIcon,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form"
import { createService } from "@/actions/services"
import { serviceSchema } from "@/validation"
import type { ServiceRow, ProviderRow } from "@/db/query/services"
import { ServiceEditorPanel } from "./service-editor-panel"

type ServiceFormValues = z.input<typeof serviceSchema>

type Props = {
  services: ServiceRow[]
  providers: ProviderRow[]
  assignments: Record<string, string[]>
}

export function ServicesWorkspace({
  services,
  providers,
  assignments,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)

  const createForm = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      name: "",
      description: "",
      durationMinutes: 30,
      price: 0,
      deliveryMode: "in_person",
      paymentMode: "pay_later",
      isActive: true,
    },
  })

  const selectedService = services.find((s) => s.id === selectedId) ?? null

  const resetCreateForm = () => {
    createForm.reset({
      name: "",
      description: "",
      durationMinutes: 30,
      price: 0,
      deliveryMode: "in_person",
      paymentMode: "pay_later",
      isActive: true,
    })
  }

  const handleCreate = () => {
    createForm.handleSubmit(async (values) => {
      startTransition(async () => {
        try {
          const result = await createService({
            ...values,
            description: values.description || null,
          })
          if (result.success && result.service) {
            toast.success("Service created")
            setSelectedId(result.service.id)
            setCreateOpen(false)
            router.refresh()
          } else {
            const msg = "message" in result ? result.message : "Could not create service"
            toast.error(msg)
          }
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Could not create service")
        }
      })
    })()
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Services
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage services, pricing, and provider assignments
          </p>
        </div>
        <Button
          onClick={() => { resetCreateForm(); setCreateOpen(true) }}
          disabled={isPending}
          className="gap-2"
        >
          <PlusIcon className="size-4" />
          Add service
        </Button>
      </div>

      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Card className="h-fit">
            <CardHeader className="border-b border-border px-4 py-3">
              <CardTitle className="flex items-center justify-between text-sm">
                <span>Services</span>
                <span className="text-muted-foreground">
                  {services.length} total
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="max-h-[60vh]">
                {services.length === 0 ? (
                  <p className="p-4 text-center text-sm text-muted-foreground">
                    No services yet
                  </p>
                ) : (
                  <div className="flex flex-col gap-1 p-2">
                    {services.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedId(s.id)}
                        className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted/30 ${
                          selectedId === s.id
                            ? "border-primary/50 bg-muted/50"
                            : "border-transparent"
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="truncate font-medium text-foreground">
                            {s.name}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {s.durationMinutes} min · ₹{Number(s.price).toFixed(2)}
                          </span>
                        </div>
                        {s.isActive ? (
                          <CircleCheckIcon className="size-3.5 shrink-0 text-primary" />
                        ) : (
                          <CircleXIcon className="size-3.5 shrink-0 text-muted-foreground/40" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          {selectedService ? (
            <ServiceEditorPanel
              key={selectedService.id}
              service={selectedService}
              providers={providers}
              assignedProviderIds={assignments[selectedService.id] ?? []}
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
                  No service selected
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
              <DialogTitle>New service</DialogTitle>
              <DialogDescription>
                Enter the details for the new service.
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
                      <Input {...field} placeholder="e.g. Pet Grooming" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={createForm.control}
                  name="durationMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Duration (min)</FormLabel>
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
                <FormField
                  control={createForm.control}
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
              </div>
              <FormField
                control={createForm.control}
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
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={createForm.control}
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
                  control={createForm.control}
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
                          <SelectItem value="both">
                            Pay Upfront or at Appointment
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={createForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem>
                    <label className="flex items-center gap-3 rounded-lg border border-border p-3">
                      <div className="flex flex-1 flex-col gap-0.5">
                        <span className="text-sm font-medium text-foreground">Active</span>
                        <span className="text-xs text-muted-foreground">
                          Visible to customers immediately after creation.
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
