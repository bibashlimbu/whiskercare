import { z } from "zod"

export const navItemSchema = z
  .object({
    label: z.string().min(1, "Label is required").max(200),
    linkType: z.enum(["category", "page", "external"]),
    categoryId: z.string().nullable().optional(),
    customUrl: z.string().nullable().optional(),
    columnGroup: z.string().max(100).nullable().optional(),
    badge: z.string().max(20).nullable().optional(),
    position: z.number().int().optional(),
    isActive: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.linkType === "category") {
      if (!data.categoryId) {
        ctx.addIssue({
          code: "custom",
          message: "Category is required for category links",
          path: ["categoryId"],
        })
      }
      if (data.customUrl) {
        ctx.addIssue({
          code: "custom",
          message: "Custom URL is not used for category links",
          path: ["customUrl"],
        })
      }
    } else {
      if (!data.customUrl) {
        ctx.addIssue({
          code: "custom",
          message: "URL is required for page and external links",
          path: ["customUrl"],
        })
      } else if (data.linkType === "external" && !data.customUrl.startsWith("http")) {
        ctx.addIssue({
          code: "custom",
          message: "External URLs must start with http:// or https://",
          path: ["customUrl"],
        })
      }
      if (data.categoryId) {
        ctx.addIssue({
          code: "custom",
          message: "Category is not used for page/external links",
          path: ["categoryId"],
        })
      }
    }
  })
