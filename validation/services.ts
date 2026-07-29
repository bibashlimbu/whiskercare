import { z } from "zod"

function parseTimeToMinutes(time: string): number | null {
  const match = time.match(/^(\d{1,2}):(\d{2})$/)
  if (!match) return null
  const hours = parseInt(match[1], 10)
  const minutes = parseInt(match[2], 10)
  if (hours > 23 || minutes > 59) return null
  return hours * 60 + minutes
}

function timeStringIsValid(time: string): boolean {
  return parseTimeToMinutes(time) !== null
}

const SERVICE_DELIVERY_MODES = ["in_person", "video", "phone"] as const
const SERVICE_PAYMENT_MODES = ["upfront", "pay_later", "both"] as const

export const serviceSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  description: z.string().nullable().optional(),
  durationMinutes: z
    .number()
    .int()
    .positive("Duration must be a positive number of minutes"),
  price: z
    .number()
    .positive("Price must be positive")
    .refine(
      (v) => /^\d+(\.\d{1,2})?$/.test(String(v)),
      "Price must be a valid amount",
    ),
  deliveryMode: z.enum(SERVICE_DELIVERY_MODES).default("in_person"),
  paymentMode: z.enum(SERVICE_PAYMENT_MODES).default("pay_later"),
  isActive: z.boolean().optional(),
})

export const serviceUpdateSchema = serviceSchema.partial()

export const providerSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  bio: z.string().nullable().optional(),
  photoUrl: z.string().min(1, "Photo URL is required").nullable().optional().or(z.literal("")),
  isActive: z.boolean().optional(),
})

export const providerUpdateSchema = providerSchema.partial()

const timeRegex = /^\d{1,2}:\d{2}$/

function refineTimeWindow(
  data: { startTime?: string; endTime?: string; slotDurationMinutes?: number },
  ctx: z.RefinementCtx,
) {
  if (!data.startTime || !data.endTime || !data.slotDurationMinutes) return

  const startMinutes = parseTimeToMinutes(data.startTime)
  const endMinutes = parseTimeToMinutes(data.endTime)

  if (startMinutes === null || endMinutes === null) return

  if (endMinutes <= startMinutes) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "End time must be strictly after start time",
      path: ["endTime"],
    })
    return
  }

  const windowMinutes = endMinutes - startMinutes
  if (windowMinutes % data.slotDurationMinutes !== 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Slot duration of ${data.slotDurationMinutes} min does not evenly divide the ${windowMinutes}-minute window (${data.startTime}–${data.endTime}). Adjust the time range or slot duration.`,
      path: ["slotDurationMinutes"],
    })
  }
}

export const availabilityTemplateSchema = z
  .object({
    providerId: z.string().min(1, "Provider is required"),
    dayOfWeek: z
      .number()
      .int()
      .min(0, "Day must be between 0 (Sunday) and 6 (Saturday)")
      .max(6, "Day must be between 0 (Sunday) and 6 (Saturday)"),
    startTime: z
      .string()
      .min(1, "Start time is required")
      .regex(timeRegex, "Time must be in HH:MM format (e.g. 10:00)")
      .refine(timeStringIsValid, "Invalid time value"),
    endTime: z
      .string()
      .min(1, "End time is required")
      .regex(timeRegex, "Time must be in HH:MM format (e.g. 18:00)")
      .refine(timeStringIsValid, "Invalid time value"),
    slotDurationMinutes: z
      .number()
      .int()
      .positive("Slot duration must be a positive number"),
    validFrom: z.string().refine(dateStringIsValid, "Date must be YYYY-MM-DD format").optional().nullable(),
    validUntil: z.string().refine(dateStringIsValid, "Date must be YYYY-MM-DD format").optional().nullable(),
    isActive: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    refineTimeWindow(data, ctx)

    if (data.validFrom && data.validUntil && data.validUntil < data.validFrom) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Valid until must be on or after valid from",
        path: ["validUntil"],
      })
    }
  })

export const availabilityTemplateUpdateSchema = z
  .object({
    providerId: z.string().min(1).optional(),
    dayOfWeek: z
      .number()
      .int()
      .min(0, "Day must be between 0 (Sunday) and 6 (Saturday)")
      .max(6, "Day must be between 0 (Sunday) and 6 (Saturday)")
      .optional(),
    startTime: z
      .string()
      .regex(timeRegex, "Time must be in HH:MM format (e.g. 10:00)")
      .refine(timeStringIsValid, "Invalid time value")
      .optional(),
    endTime: z
      .string()
      .regex(timeRegex, "Time must be in HH:MM format (e.g. 18:00)")
      .refine(timeStringIsValid, "Invalid time value")
      .optional(),
    slotDurationMinutes: z.number().int().positive("Slot duration must be a positive number").optional(),
    validFrom: z.string().refine(dateStringIsValid, "Date must be YYYY-MM-DD format").optional().nullable(),
    validUntil: z.string().refine(dateStringIsValid, "Date must be YYYY-MM-DD format").optional().nullable(),
    isActive: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    refineTimeWindow(data, ctx)

    if (data.validFrom && data.validUntil && data.validUntil < data.validFrom) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Valid until must be on or after valid from",
        path: ["validUntil"],
      })
    }
  })

export const availabilityOverrideSchema = z
  .object({
    providerId: z.string().min(1, "Provider is required"),
    date: z
      .string()
      .min(1, "Date is required")
      .refine(dateStringIsValid, "Date must be in YYYY-MM-DD format"),
    startTime: z
      .string()
      .min(1, "Start time is required")
      .regex(timeRegex, "Time must be in HH:MM format (e.g. 10:00)")
      .refine(timeStringIsValid, "Invalid time value"),
    endTime: z
      .string()
      .min(1, "End time is required")
      .regex(timeRegex, "Time must be in HH:MM format (e.g. 18:00)")
      .refine(timeStringIsValid, "Invalid time value"),
    slotDurationMinutes: z
      .number()
      .int()
      .positive("Slot duration must be a positive number"),
    isActive: z.boolean().optional(),
    note: z.string().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    refineTimeWindow(data, ctx)
  })

export const availabilityOverrideUpdateSchema = z
  .object({
    providerId: z.string().min(1).optional(),
    date: z
      .string()
      .refine(dateStringIsValid, "Date must be in YYYY-MM-DD format")
      .optional(),
    startTime: z
      .string()
      .regex(timeRegex, "Time must be in HH:MM format (e.g. 10:00)")
      .refine(timeStringIsValid, "Invalid time value")
      .optional(),
    endTime: z
      .string()
      .regex(timeRegex, "Time must be in HH:MM format (e.g. 18:00)")
      .refine(timeStringIsValid, "Invalid time value")
      .optional(),
    slotDurationMinutes: z.number().int().positive("Slot duration must be a positive number").optional(),
    isActive: z.boolean().optional(),
    note: z.string().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    refineTimeWindow(data, ctx)
  })

export { parseTimeToMinutes }

function dateStringIsValid(date: string): boolean {
  const match = date.match(/^\d{4}-\d{2}-\d{2}$/)
  if (!match) return false
  const [y, m, d] = date.split("-").map(Number)
  const parsed = new Date(y, m - 1, d)
  return (
    parsed.getFullYear() === y &&
    parsed.getMonth() === m - 1 &&
    parsed.getDate() === d
  )
}

export const blackoutSchema = z
  .object({
    providerId: z.string().min(1, "Provider is required"),
    startDate: z
      .string()
      .min(1, "Start date is required")
      .refine(dateStringIsValid, "Date must be in YYYY-MM-DD format"),
    endDate: z
      .string()
      .min(1, "End date is required")
      .refine(dateStringIsValid, "Date must be in YYYY-MM-DD format"),
    reason: z.string().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (!dateStringIsValid(data.startDate) || !dateStringIsValid(data.endDate))
      return

    if (data.endDate < data.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "End date must be on or after the start date",
        path: ["endDate"],
      })
    }
  })

export const bookingDetailsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your full name")
    .max(100, "Name is too long"),
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Please enter a valid email address"),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid phone number")
    .max(30),
  petName: z
    .string()
    .trim()
    .min(1, "Pet name is required")
    .max(50, "Pet name is too long"),
  notes: z
    .string()
    .trim()
    .max(500, "Notes must be under 500 characters")
    .optional()
    .or(z.literal("")),
})

export type BookingDetailsInput = z.infer<typeof bookingDetailsSchema>

export const bookingLoggedInSchema = z.object({
  name: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  petName: z
    .string()
    .trim()
    .min(1, "Pet name is required")
    .max(50, "Pet name is too long"),
  notes: z
    .string()
    .trim()
    .max(500, "Notes must be under 500 characters")
    .optional()
    .or(z.literal("")),
})

export const findBookingSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Email is required")
    .email("Please enter a valid email address")
    .max(200, "Email is too long"),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, "Reference code is required")
    .max(8, "Reference code is too long"),
})

export const bookingSchema = z
  .object({
    serviceId: z.string().min(1, "Service is required"),
    providerId: z.string().min(1, "Provider is required"),
    slotId: z.string().min(1, "Slot is required"),
    durationMinutes: z.number().int().min(1, "Service duration is required"),
    petName: z.string().min(1, "Pet name is required").max(200),
    notes: z.string().max(2000).optional(),
    userId: z.string().optional(),
    guestName: z.string().trim().min(1, "Pet owner name is required").max(200).optional(),
    guestEmail: z.string().trim().email("Invalid email address").optional(),
    guestPhone: z.string().trim().min(1, "Phone number is required").max(30).optional(),
  })
  .superRefine((data, ctx) => {
    const hasUser = Boolean(data.userId)
    const hasGuest =
      Boolean(data.guestName) &&
      Boolean(data.guestEmail) &&
      Boolean(data.guestPhone)

    if (hasUser && hasGuest) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Booking cannot have both a user and guest details",
        path: ["userId"],
      })
      return
    }

    if (!hasUser && !hasGuest) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Either a logged-in user or complete guest details (name, email, phone) are required",
        path: ["guestEmail"],
      })
    }
  })
