import { redirect } from "next/navigation"
import { headers } from "next/headers"

import { db } from "@/db"
import { category } from "@/db/schema"
import { auth } from "@/lib/auth"
import { BackButton } from "@/components/ui/back-button"
import { LandingSectionForm } from "@/components/admin/landing-sections/landing-section-form"
import { createLandingSection } from "@/actions/landing-sections"
import { getProductsForPicker } from "@/db/query/products"
import { getBrands } from "@/db/query/brands"

async function NewLandingSectionPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user.role !== "admin") redirect("/user/dashboard")

  const [categories, brands, pickerResult] = await Promise.all([
    db.select({ id: category.id, name: category.name }).from(category).orderBy(category.name),
    getBrands(),
    getProductsForPicker({ pageSize: 200 }),
  ])

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2">
        <BackButton href="/admin/landing-sections" />
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">New section</h1>
      </div>
      <LandingSectionForm
        categories={categories}
        brands={brands.map((b) => ({ id: b.id, name: b.name }))}
        availableProducts={pickerResult.products.map((p) => ({
          id: p.id,
          name: p.name,
          image: p.primaryImage,
        }))}
        onSave={createLandingSection}
        isPending={false}
        mode="create"
      />
    </div>
  )
}

export default NewLandingSectionPage
