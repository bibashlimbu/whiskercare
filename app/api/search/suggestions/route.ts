import { db } from "@/db"
import { product } from "@/db/schema"
import { and, eq, sql } from "drizzle-orm"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get("q")?.trim()

  const rows = q
    ? await db
        .select({ name: product.name })
        .from(product)
        .where(and(eq(product.isActive, true), sql`${product.name} ILIKE ${"%" + q + "%"}`))
        .limit(20)
    : await db
        .select({ name: product.name })
        .from(product)
        .where(eq(product.isActive, true))
        .limit(100)

  return Response.json({ suggestions: rows.map((r) => r.name) })
}
