"use server"

import { headers } from "next/headers"

import { auth } from "@/lib/auth"

async function requireUser() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user?.id) {
    throw new Error("You must be signed in")
  }
  return session
}

export async function getSessions() {
  try {
    await requireUser()
    const sessions = await auth.api.listSessions({ headers: await headers() })
    return { success: true as const, sessions }
  } catch (e) {
    return {
      success: false as const,
      message: e instanceof Error ? e.message : "Failed to fetch sessions",
    }
  }
}

export async function revokeSession(token: string) {
  try {
    await requireUser()
    await auth.api.revokeSession({
      headers: await headers(),
      body: { token },
    })
    return { success: true as const }
  } catch (e) {
    return {
      success: false as const,
      message: e instanceof Error ? e.message : "Failed to revoke session",
    }
  }
}

export async function revokeOtherSessions() {
  try {
    await requireUser()
    await auth.api.revokeOtherSessions({ headers: await headers() })
    return { success: true as const }
  } catch (e) {
    return {
      success: false as const,
      message: e instanceof Error ? e.message : "Failed to revoke other sessions",
    }
  }
}
