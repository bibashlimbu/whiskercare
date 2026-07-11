import { redirect } from "next/navigation"
import { headers } from "next/headers"

import { db } from "@/db"
import { category } from "@/db/schema"
import { auth } from "@/lib/auth"
import { LandingSectionForm } from "@/components/admin/landing-sections/landing-section-form"
import { getLandingSectionById } from "@/db/query/landing-sections"
import { getProductsForPicker, getProductsByIds } from "@/db/query/products"
import { getBrands } from "@/db/query/brands"
import { updateLandingSection } from "@/actions/landing-sections"
import { BackButton } from "@/components/ui/back-button"

type Props = {
  params: Promise<{ id: string }>
}

async function EditLandingSectionPage({ params }: Props) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user.role !== "admin") redirect("/user/dashboard")

  const { id } = await params
  const section = await getLandingSectionById(id)

  if (!section) {
    return <div className="p-8 text-muted-foreground">Section not found.</div>
  }

  const [categories, brands, pickerResult] = await Promise.all([
    db.select({ id: category.id, name: category.name }).from(category).orderBy(category.name),
    getBrands(),
    getProductsForPicker({ pageSize: 200 }),
  ])

  const productIds = section.products.map((p) => p.productId)
  const productRows = productIds.length > 0 ? await getProductsByIds(productIds) : []

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2">
        <BackButton href="/admin/landing-sections" />
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">edit section</h1>
      </div>
      <LandingSectionForm
        defaultValues={{
          title: section.title,
          subtitle: section.subtitle,
          slug: section.slug,
          type: section.type as "manual" | "rule",
          displayMode: section.displayMode,
          columns: section.columns,
          isActive: section.isActive,
          productLimit: section.productLimit,
          productIds,
          categoryId: section.rule?.categoryId ?? null,
          brandIds: section.rule?.brandIds ?? [],
          minDiscountPercent: section.rule?.minDiscountPercent ?? null,
          maxDiscountPercent: section.rule?.maxDiscountPercent ?? null,
          sortBy: (section.rule?.sortBy as "discount" | "newest" | "best_selling" | "price_asc") ?? "discount",
        }}
        categories={categories}
        brands={brands.map((b) => ({ id: b.id, name: b.name }))}
        availableProducts={Array.from(
          new Map([
            ...productRows.map((p) => [p.id, { id: p.id, name: p.name, image: p.primaryImage }] as const),
            ...pickerResult.products.map((p) => [p.id, { id: p.id, name: p.name, image: p.primaryImage }] as const),
          ]).values(),
        )}
        onSave={updateLandingSection.bind(null, id)}
        isPending={false}
        mode="edit"
      />
    </div>
  )
}

export default EditLandingSectionPage
