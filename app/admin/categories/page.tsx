import { CategoryWorkspace } from "@/components/admin/category/category-workspace"
import { getCategoryTree } from "@/db/query/category"

export default async function CategoriesPage() {
  const tree = await getCategoryTree()

  return <CategoryWorkspace tree={tree} />
}
