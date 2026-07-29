import "dotenv/config"
import { randomUUID } from "crypto"
import { asc, count } from "drizzle-orm"

import { db } from "@/db"
import { navItem, category } from "@/db/schema"

type CategoryRow = {
  id: string
  name: string
  slug: string
  parentId: string | null
  sortOrder: number
}

type CategoryNode = CategoryRow & { children: CategoryNode[] }

async function hasNavItems(): Promise<boolean> {
  const [row] = await db
    .select({ value: count() })
    .from(navItem)
  return row.value > 0
}

async function getAllCategories(): Promise<CategoryRow[]> {
  return db
    .select({
      id: category.id,
      name: category.name,
      slug: category.slug,
      parentId: category.parentId,
      sortOrder: category.sortOrder,
    })
    .from(category)
    .orderBy(asc(category.sortOrder))
}

function buildTree(rows: CategoryRow[]): CategoryNode[] {
  const map = new Map<string, CategoryNode>()
  const roots: CategoryNode[] = []

  for (const row of rows) {
    map.set(row.id, { ...row, children: [] })
  }

  for (const node of map.values()) {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children.push(node)
    } else if (!node.parentId) {
      roots.push(node)
    }
  }

  return roots
}

async function insertNavItem(values: {
  label: string
  linkType: "category" | "page" | "external"
  categoryId?: string | null
  customUrl?: string | null
  columnGroup?: string | null
  parentId?: string | null
  position: number
  isActive?: boolean
}) {
  const id = randomUUID()
  await db.insert(navItem).values({
    id,
    label: values.label,
    linkType: values.linkType,
    categoryId: values.categoryId ?? null,
    customUrl: values.customUrl ?? null,
    columnGroup: values.columnGroup ?? null,
    parentId: values.parentId ?? null,
    position: values.position,
    isActive: values.isActive ?? true,
  })
  return id
}

async function seedNavigation() {
  const alreadySeeded = await hasNavItems()
  if (alreadySeeded) {
    console.log("nav_item table already has rows — skipping seed.")
    return
  }

  const categories = await getAllCategories()
  const tree = buildTree(categories)

  console.log("Seeding Shop page link...")
  const shopId = await insertNavItem({
    label: "Shop",
    linkType: "page",
    customUrl: "/shop",
    position: 0,
  })
  console.log(`  ✓ Shop (id: ${shopId})`)

  let position = 1

  for (const root of tree) {
    console.log(`\nSeeding "${root.name}" top-level nav item...`)
    const topId = await insertNavItem({
      label: root.name,
      linkType: "category",
      categoryId: root.id,
      position,
    })
    position++

    if (root.children.length === 0) {
      console.log(`  ✓ ${root.name} (no children, plain link)`)
      continue
    }

    let childPos = 0
    for (const subcategory of root.children) {
      if (subcategory.children.length > 0) {
        for (const leaf of subcategory.children) {
          await insertNavItem({
            label: leaf.name,
            linkType: "category",
            categoryId: leaf.id,
            columnGroup: subcategory.name,
            parentId: topId,
            position: childPos,
          })
          childPos++
        }
        console.log(
          `  ✓ Column "${subcategory.name}" → ${subcategory.children.length} leaf items`,
        )
      } else {
        await insertNavItem({
          label: subcategory.name,
          linkType: "category",
          categoryId: subcategory.id,
          columnGroup: subcategory.name,
          parentId: topId,
          position: childPos,
        })
        childPos++
        console.log(`  ✓ Column "${subcategory.name}" (no leaves, self-link)`)
      }
    }
  }

  console.log("\nNavigation seed complete.")
}

seedNavigation()
  .then(() => {
    console.log("Done.")
    process.exit(0)
  })
  .catch((e) => {
    console.error("Navigation seed failed:", e)
    process.exit(1)
  })
