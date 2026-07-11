import { getProducts } from "@/db/query/products"
import { getBrands } from "@/db/query/brands"
import { getAllCategoriesFlat } from "@/db/query/category"
import { ProductWorkspace } from "@/components/admin/products/product-workspace"

export default async function ProductsPage() {
  const [products, brands, categories] = await Promise.all([
    getProducts(),
    getBrands(),
    getAllCategoriesFlat(),
  ])

  return <ProductWorkspace products={products} brands={brands} categories={categories} />
}
