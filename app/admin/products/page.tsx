import { Suspense } from "react"
import { getProductsManager } from "@/db/query/products"
import { getBrands } from "@/db/query/brands"
import { getAllCategoriesFlat } from "@/db/query/category"
import { ProductWorkspace } from "@/components/admin/products/product-workspace"

type Props = {
  searchParams: Promise<{
    page?: string
    q?: string
    category?: string
    brand?: string
    status?: string
    stock?: string
    minPrice?: string
    maxPrice?: string
  }>
}

async function ProductsContent({ searchParams }: { searchParams: Props["searchParams"] }) {
  const sp = await searchParams
  const rawPage = sp.page ? Number(sp.page) : 1
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1
  const rawMin = sp.minPrice ? Number(sp.minPrice) : undefined
  const minPrice = rawMin !== undefined && Number.isFinite(rawMin) && rawMin >= 0 ? rawMin : undefined
  const rawMax = sp.maxPrice ? Number(sp.maxPrice) : undefined
  const maxPrice = rawMax !== undefined && Number.isFinite(rawMax) && rawMax >= 0 ? rawMax : undefined
  const status = sp.status === "active" || sp.status === "inactive" ? sp.status : "all"
  const stockStatus = sp.stock === "in_stock" || sp.stock === "out_of_stock" ? sp.stock : undefined

  const [result, brands, categories] = await Promise.all([
    getProductsManager({
      search: sp.q || undefined,
      categoryId: sp.category || undefined,
      brandId: sp.brand || undefined,
      status,
      minPrice,
      maxPrice,
      stockStatus,
      page,
      pageSize: 10,
    }),
    getBrands(),
    getAllCategoriesFlat(),
  ])

  return (
    <ProductWorkspace
      products={result.products}
      brands={brands}
      categories={categories}
      page={result.page}
      totalPages={result.totalPages}
      total={result.total}
      search={sp.q || ""}
      categoryId={sp.category || ""}
      brandId={sp.brand || ""}
      status={status}
      stockStatus={sp.stock || ""}
      minPrice={minPrice != null ? String(minPrice) : ""}
      maxPrice={maxPrice != null ? String(maxPrice) : ""}
    />
  )
}

export default function ProductsPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="p-8 text-muted-foreground">Loading...</div>}>
      <ProductsContent searchParams={searchParams} />
    </Suspense>
  )
}
