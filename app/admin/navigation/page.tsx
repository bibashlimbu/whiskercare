import { NavWorkspace } from "@/components/admin/navigation/nav-workspace"
import { getAdminNavigation } from "@/db/query/navigation"
import { getAllCategoriesFlat } from "@/db/query/category"

export default async function NavigationPage() {
  const [navTree, categories] = await Promise.all([
    getAdminNavigation(),
    getAllCategoriesFlat(),
  ])

  return <NavWorkspace navTree={navTree} categories={categories} />
}
