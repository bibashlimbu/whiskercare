"use server"

import { and, desc, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"

import { db } from "@/db"
import { address } from "@/db/schema"
import { auth } from "@/lib/auth"
import { generateAddressSchema, getActiveFieldSet } from "@/lib/addresses/field-sets"
import { formatZodError } from "@/validation"

export type SavedAddress = {
  id: string
  label: string | null
  fields: Record<string, string>
  isDefault: boolean
  createdAt: Date
}

async function requireUserId(): Promise<string> {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user?.id) {
    throw new Error("You must be signed in")
  }
  return session.user.id
}

export async function getAddresses(): Promise<SavedAddress[]> {
  const userId = await requireUserId()
  const rows = await db
    .select()
    .from(address)
    .where(eq(address.userId, userId))
    .orderBy(desc(address.isDefault), desc(address.createdAt))
  return rows.map((r) => ({
    id: r.id,
    label: r.label,
    fields: r.fields as Record<string, string>,
    isDefault: r.isDefault,
    createdAt: r.createdAt,
  }))
}

export async function createAddress(input: {
  label?: string
  fields: Record<string, string>
  isDefault?: boolean
}) {
  const userId = await requireUserId()

  const fieldSet = getActiveFieldSet()
  const schema = generateAddressSchema(fieldSet)
  const parsed = schema.safeParse(input.fields)
  if (!parsed.success) {
    return { success: false as const, errors: formatZodError(parsed.error) }
  }

  if (input.isDefault) {
    await db
      .update(address)
      .set({ isDefault: false })
      .where(eq(address.userId, userId))
  }

  const [created] = await db
    .insert(address)
    .values({
      userId,
      label: input.label ?? null,
      fields: parsed.data,
      isDefault: input.isDefault ?? false,
    })
    .returning({ id: address.id })

  revalidatePath("/user/account")
  return { success: true as const, id: created.id }
}

export async function updateAddress(
  id: string,
  input: {
    label?: string
    fields: Record<string, string>
    isDefault?: boolean
  },
) {
  const userId = await requireUserId()

  const [existing] = await db
    .select()
    .from(address)
    .where(and(eq(address.id, id), eq(address.userId, userId)))
    .limit(1)
  if (!existing) {
    return { success: false as const, errors: ["Address not found"] }
  }

  const fieldSet = getActiveFieldSet()
  const schema = generateAddressSchema(fieldSet)
  const parsed = schema.safeParse(input.fields)
  if (!parsed.success) {
    return { success: false as const, errors: formatZodError(parsed.error) }
  }

  if (input.isDefault) {
    await db
      .update(address)
      .set({ isDefault: false })
      .where(eq(address.userId, userId))
  }

  await db
    .update(address)
    .set({
      label: input.label ?? existing.label,
      fields: parsed.data,
      isDefault: input.isDefault ?? existing.isDefault,
    })
    .where(eq(address.id, id))

  revalidatePath("/user/account")
  return { success: true as const }
}

export async function deleteAddress(id: string) {
  const userId = await requireUserId()

  const [existing] = await db
    .select()
    .from(address)
    .where(and(eq(address.id, id), eq(address.userId, userId)))
    .limit(1)
  if (!existing) {
    return { success: false as const, errors: ["Address not found"] }
  }

  await db.delete(address).where(eq(address.id, id))
  revalidatePath("/user/account")
  return { success: true as const }
}

export async function setDefaultAddress(id: string) {
  const userId = await requireUserId()

  const [existing] = await db
    .select()
    .from(address)
    .where(and(eq(address.id, id), eq(address.userId, userId)))
    .limit(1)
  if (!existing) {
    return { success: false as const, errors: ["Address not found"] }
  }

  await db
    .update(address)
    .set({ isDefault: false })
    .where(eq(address.userId, userId))

  await db
    .update(address)
    .set({ isDefault: true })
    .where(eq(address.id, id))

  revalidatePath("/user/account")
  return { success: true as const }
}
