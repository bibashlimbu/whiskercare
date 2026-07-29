"use server"

import { eq } from "drizzle-orm"
import { db } from "@/db"
import { pendingSignup } from "@/db/schema/pending-signup-schema"
import { auth } from "@/lib/auth"
import { sendEmail } from "@/lib/email"
import { headers } from "next/headers"

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

function getSubject(type: string) {
  const labels: Record<string, string> = {
    "email-verification": "Verify your email",
  }
  return `WhiskerCare - ${labels[type] || "Verification code"}`
}

function otpEmailText(otp: string) {
  return [
    `Your verification code is: ${otp}`,
    "",
    "This code expires in 5 minutes.",
    "",
    "If you didn't request this, please ignore this email.",
    "",
    "Best regards",
    "WhiskerCare Team",
  ].join("\n")
}

export async function sendSignupOtp({
  name,
  email,
  password,
}: {
  name: string
  email: string
  password: string
}): Promise<{ success: boolean; error?: string }> {
  try {
    await db.delete(pendingSignup).where(eq(pendingSignup.email, email))
  } catch (e) {
    console.error("sendSignupOtp: failed to delete old records", e)
    return { success: false, error: "Database error. Please try again." }
  }

  const otp = generateOtp()
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000)

  try {
    await db.insert(pendingSignup).values({
      id: crypto.randomUUID(),
      email,
      name,
      password,
      otp,
      expiresAt,
    })
  } catch (e) {
    console.error("sendSignupOtp: failed to insert pending_signup", e)
    return { success: false, error: "Database error. Please try again." }
  }

  try {
    await sendEmail({
      to: email,
      subject: getSubject("email-verification"),
      text: otpEmailText(otp),
    })
  } catch (e) {
    console.error("sendSignupOtp: failed to send email (record saved, user can resend)", e)
  }

  return { success: true }
}

export async function verifySignupOtp({
  email,
  otp,
}: {
  email: string
  otp: string
}): Promise<{ success: boolean; error?: string }> {
  let pending: typeof pendingSignup.$inferSelect | undefined

  try {
    const rows = await db.select().from(pendingSignup).where(eq(pendingSignup.email, email))
    pending = rows[0]
  } catch (e) {
    console.error("verifySignupOtp: failed to query pending_signup", e)
    return { success: false, error: "Database error. Please try again." }
  }

  if (!pending) {
    return { success: false, error: "No pending signup found. Please sign up again." }
  }

  if (new Date() > pending.expiresAt) {
    await db.delete(pendingSignup).where(eq(pendingSignup.email, email)).catch(() => {})
    return { success: false, error: "Verification code has expired. Please sign up again." }
  }

  if (pending.otp !== otp) {
    return { success: false, error: "Invalid verification code." }
  }

  try {
    await auth.api.signUpEmail({
      body: {
        name: pending.name,
        email: pending.email,
        password: pending.password,
      },
      headers: await headers(),
    })

    await auth.api.signInEmail({
      body: {
        email: pending.email,
        password: pending.password,
      },
      headers: await headers(),
    })
  } catch (e) {
    console.error("verifySignupOtp: failed to create account or sign in", e)
    return { success: false, error: "Failed to create account. Please try again." }
  }

  await db.delete(pendingSignup).where(eq(pendingSignup.email, email)).catch(() => {})

  return { success: true }
}

export async function resendSignupOtp({
  email,
}: {
  email: string
}): Promise<{ success: boolean; error?: string }> {
  let pending: typeof pendingSignup.$inferSelect | undefined

  try {
    const rows = await db.select().from(pendingSignup).where(eq(pendingSignup.email, email))
    pending = rows[0]
  } catch (e) {
    console.error("resendSignupOtp: failed to query pending_signup", e)
    return { success: false, error: "Database error. Please try again." }
  }

  if (!pending) {
    return { success: false, error: "No pending signup found. Please sign up again." }
  }

  const otp = generateOtp()
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000)

  try {
    await db
      .update(pendingSignup)
      .set({ otp, expiresAt })
      .where(eq(pendingSignup.email, email))
  } catch (e) {
    console.error("resendSignupOtp: failed to update pending_signup", e)
    return { success: false, error: "Database error. Please try again." }
  }

  try {
    await sendEmail({
      to: email,
      subject: getSubject("email-verification"),
      text: otpEmailText(otp),
    })
  } catch (e) {
    console.error("resendSignupOtp: failed to send email (record saved, user can resend)", e)
  }

  return { success: true }
}
