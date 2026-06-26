"use server"

import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

export const signIn = async ({ email, password }: { email: string; password: string }) => {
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
  redirect(role === "admin" ? "/admin/dashboard" : "/user/dashboard")
}
