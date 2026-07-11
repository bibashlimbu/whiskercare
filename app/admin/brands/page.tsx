import { BrandWorkspace } from "@/components/admin/brands/brand-workspace"
import { getBrands } from "@/db/query/brands"

export default async function BrandsPage() {
  const brands = await getBrands()

  return <BrandWorkspace brands={brands} />
}
