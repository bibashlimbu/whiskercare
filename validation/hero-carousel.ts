import { z } from "zod"

export const heroCarouselSlideSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  subtitle: z.string().max(500).optional().default(""),
  eyebrow: z.string().max(200).optional().default(""),
  ctaLabel: z.string().max(100).optional().default(""),
  href: z.string().max(500).optional().default(""),
  desktopImage: z.string().min(1, "Desktop image is required"),
  mobileImage: z.string().min(1, "Mobile image is required"),
  status: z.enum(["published", "draft", "scheduled"]).optional(),
  publishAt: z.string().nullable().optional(),
  sortOrder: z.number().int().optional(),
  isVisible: z.boolean().optional(),
})

export const heroCarouselSettingsSchema = z.object({
  autoplay: z.boolean(),
  loop: z.boolean(),
  showArrows: z.boolean(),
  showDots: z.boolean(),
  intervalMs: z.number().int().min(1000, "Interval must be at least 1000ms").max(30000, "Interval must be at most 30000ms"),
})
