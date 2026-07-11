"use server"

import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

const isSafeRedirect = (value: string | null | undefined) =>
  !!value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")

export const signIn = async ({
  email,
  password,
  redirectTo,
}: {
  email: string
  password: string
  redirectTo?: string | null
}) => {
  let response: Awaited<ReturnType<typeof auth.api.signInEmail>>

  try {
    response = await auth.api.signInEmail({
      body: { email, password },
      headers: await headers(),
    })
  } catch (error) {
    return {
      success: false,
      message: "Invalid email or password",
    }
  }

  const role = (response.user as { role?: string }).role || "user"

  if (isSafeRedirect(redirectTo) && redirectTo) {
    redirect(redirectTo)
  }

  redirect(role === "admin" ? "/admin/dashboard" : "/user/dashboard")
}
