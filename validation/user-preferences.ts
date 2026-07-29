import { z } from "zod"

export const updatePreferencesSchema = z.object({
  promotionalEmailsOptIn: z.boolean(),
})

export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>
