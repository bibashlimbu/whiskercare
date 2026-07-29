"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { useForm, type Resolver } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { initiateBooking } from "@/actions/bookings"
import {
  bookingDetailsSchema,
  bookingLoggedInSchema,
  type BookingDetailsInput,
} from "@/validation"

type Props = {
  serviceId: string
  providerId: string
  slotId: string
  serviceName: string
  providerName: string
  price: number
  paymentMode: "upfront" | "pay_later" | "both"
  durationMinutes: number
  slotStartsAt: string
  user: { name?: string | null; email?: string | null } | null
}

function formatSlot(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString([], {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function BookingDetailsForm({
  serviceId,
  providerId,
  slotId,
  serviceName,
  providerName,
  price,
  paymentMode,
  durationMinutes,
  slotStartsAt,
  user,
}: Props) {
  const router = useRouter()
  const [esewaRedirect, setEsewaRedirect] = useState<{
    url: string
    fields: Record<string, string>
  } | null>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const isGuest = !user
  const [chosenMode, setChosenMode] = useState<"upfront" | "pay_later">("pay_later")
  const isUpfront =
    paymentMode === "upfront" ||
    (paymentMode === "both" && chosenMode === "upfront")

  const form = useForm<BookingDetailsInput>({
    resolver: (isGuest
      ? zodResolver(bookingDetailsSchema)
      : zodResolver(bookingLoggedInSchema)) as Resolver<BookingDetailsInput>,
    defaultValues: {
      name: user?.name ?? "",
      email: user?.email ?? "",
      phone: "",
      petName: "",
      notes: "",
    },
  })

  const {
    formState: { isSubmitting },
  } = form

  // Auto-submit the eSewa POST form when the redirect data arrives.
  useEffect(() => {
    if (esewaRedirect && formRef.current) {
      formRef.current.submit()
    }
  }, [esewaRedirect])

  const handleSubmit = form.handleSubmit(async (values) => {
    const result = await initiateBooking({
      serviceId,
      providerId,
      slotId,
      petName: values.petName,
      notes: values.notes || undefined,
      guestName: isGuest ? values.name : undefined,
      guestEmail: isGuest ? values.email : undefined,
      guestPhone: isGuest ? values.phone : undefined,
      paymentModeChoice: chosenMode,
      durationMinutes,
    })

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          if (field in form.getValues()) {
            form.setError(field as keyof BookingDetailsInput, {
              type: "server",
              message: messages[0],
            })
          }
        }
        const firstField = Object.keys(result.fieldErrors)[0]
        if (firstField) {
          const el = document.querySelector(`[name="${firstField}"]`)
          el?.scrollIntoView({ behavior: "smooth", block: "center" })
        }
      } else {
        toast.error(result.message)
      }
      return
    }

    if (result.redirectUrl && result.postData) {
      setEsewaRedirect({ url: result.redirectUrl, fields: result.postData })
      return
    }

    if (result.redirectUrl) {
      window.location.href = result.redirectUrl
      return
    }

    toast.success("Booking confirmed")
    router.push(`/consult-vet/confirmation/${result.bookingId}`)
  })

  return (
    <>
    <Form {...form}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        <div className="rounded-lg border border-border p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">
              {serviceName}
            </span>
            <span className="text-sm font-medium text-foreground">
              ₹{price.toFixed(2)}
            </span>
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {providerName} · {durationMinutes} min
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {formatSlot(slotStartsAt)}
          </div>
          <div className="mt-2">
            <span className="inline-block rounded-full bg-muted px-2 py-0.5 text-xs text-foreground">
              {isUpfront ? "Pay now" : "Pay at appointment"}
            </span>
          </div>
        </div>

        {paymentMode === "both" && (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-foreground">
              Payment option
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={chosenMode === "upfront" ? "default" : "outline"}
                size="sm"
                onClick={() => setChosenMode("upfront")}
              >
                Pay now ₹{price.toFixed(2)}
              </Button>
              <Button
                type="button"
                variant={chosenMode === "pay_later" ? "default" : "outline"}
                size="sm"
                onClick={() => setChosenMode("pay_later")}
              >
                Pay at appointment
              </Button>
            </div>
          </div>
        )}

        {user ? (
          <>
            <p className="text-sm text-muted-foreground">
              Booking as <span className="font-medium text-foreground">{user.name}</span>{" "}
              ({user.email})
            </p>
            {/* Keep values in form state for validation while hiding fields. */}
            <input type="hidden" {...form.register("name")} />
            <input type="hidden" {...form.register("email")} />
            <input type="hidden" {...form.register("phone")} />
          </>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your name</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Full name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input {...field} type="email" placeholder="you@example.com" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Phone</FormLabel>
                  <FormControl>
                    <Input {...field} type="tel" placeholder="+977 ..." />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        )}

        <FormField
          control={form.control}
          name="petName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Pet name</FormLabel>
              <FormControl>
                <Input {...field} placeholder="e.g. Bruno" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes (optional)</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  placeholder="Reason for consult, special requests, etc."
                  className="min-h-20"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button
          type="submit"
          disabled={isSubmitting}
          className="gap-2"
        >
          {isSubmitting
            ? "Processing..."
            : isUpfront
              ? `Pay now ₹${price.toFixed(2)}`
              : "Confirm booking"}
        </Button>
      </form>
    </Form>

    {esewaRedirect && (
      <form
        ref={formRef}
        method="POST"
        action={esewaRedirect.url}
        className="hidden"
      >
        {Object.entries(esewaRedirect.fields).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
      </form>
    )}
  </>
  )
}
