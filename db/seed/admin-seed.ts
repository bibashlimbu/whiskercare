import "dotenv/config"
import { eq } from "drizzle-orm"
import { db } from "@/db"
import { user, account } from "@/db/schema"
import { hashPassword } from "@better-auth/utils/password"

async function seedAdmin() {
  const adminEmail = process.env.ADMIN_EMAIL
  const adminPassword = process.env.ADMIN_PASSWORD
  const adminName = process.env.ADMIN_NAME

  if (!adminEmail || !adminPassword || !adminName) {
    throw new Error("ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_NAME must be set")
  }

  const existing = await db.select().from(user).where(eq(user.email, adminEmail)).limit(1)

  if (existing.length > 0) {
    console.log("Admin already exists, skipping.")
    return
  }

  const userId = crypto.randomUUID()
  const hashed = await hashPassword(adminPassword)

  await db.insert(user).values({
    id: userId,
    name: adminName,
    email: adminEmail,
    emailVerified: true,
    role: "admin",
  })

  await db.insert(account).values({
    id: crypto.randomUUID(),
    accountId: adminEmail,
    providerId: "credential",
    userId,
    password: hashed,
  })

  console.log("Admin created successfully")
}

seedAdmin()
  .then(() => console.log("Admin seed complete"))
  .catch((e) => console.error("Admin seed failed:", e))
