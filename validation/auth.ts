import { z } from "zod"

export const signUpSchema = z
  .object({
    name: z.string().min(1, "Name is required").max(100, "Name must be under 100 characters"),
    email: z.string().email("Invalid email address"),
    password: z.string()
      .min(8, "At least 8 characters")
      .max(128, "Password must be under 128 characters")
      .regex(/[A-Z]/, "At least 1 uppercase letter")
      .regex(/[a-z]/, "At least 1 lowercase letter")
      .regex(/\d/, "At least 1 number")
      .regex(/[^A-Za-z0-9]/, "At least 1 special character"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })

export type SignUpFormValues = z.infer<typeof signUpSchema>
