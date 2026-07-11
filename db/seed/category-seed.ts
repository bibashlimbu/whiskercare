import "dotenv/config"
import { eq } from "drizzle-orm"
import { db } from "@/db"
import { category } from "@/db/schema"

async function ensureCategory(
  name: string,
  slug: string,
  description: string | null,
  sortOrder: number,
  parentSlug: string | null = null,
) {
  const existing = await db
    .select({ id: category.id })
    .from(category)
    .where(eq(category.slug, slug))
    .limit(1)

  if (existing.length > 0) {
    console.log(`  ↳ ${name} already exists, skipping.`)
    return existing[0].id
  }

  let parentId: string | null = null
  if (parentSlug) {
    const [parent] = await db
      .select({ id: category.id })
      .from(category)
      .where(eq(category.slug, parentSlug))
      .limit(1)
    if (!parent) {
      throw new Error(`Parent category with slug "${parentSlug}" not found`)
    }
    parentId = parent.id
  }

  const id = crypto.randomUUID()
  await db.insert(category).values({
    id,
    name,
    slug,
    description,
    sortOrder,
    isActive: true,
    showOnHome: parentId === null,
    parentId,
  })

  console.log(`  ✓ ${name} created`)
  return id
}

const rootCategories = [
  { name: "Dogs", slug: "dogs", description: "Food, treats, toys & more", sortOrder: 0 },
  { name: "Cats", slug: "cats", description: "Everything for your feline friend", sortOrder: 1 },
  { name: "Small Pets", slug: "small-pets", description: "Birds, hamsters & beyond", sortOrder: 2 },
  { name: "Pharmacy", slug: "pharmacy", description: "Pet medicines & health supplies", sortOrder: 3 },
  { name: "Vet Care", slug: "vet-care", description: "Book a veterinary consultation", sortOrder: 4 },
  { name: "Grooming", slug: "grooming", description: "Shampoo, tools & styling", sortOrder: 5 },
]

const subcategories: { name: string; slug: string; description: string | null; sortOrder: number; parentSlug: string }[] = [
  { name: "Food", slug: "dogs-food", description: "Dry, wet, fresh & prescription food", sortOrder: 0, parentSlug: "dogs" },
  { name: "Treats & Biscuits", slug: "dogs-treats", description: "Biscuits, chews & dental treats", sortOrder: 1, parentSlug: "dogs" },
  { name: "Toys", slug: "dogs-toys", description: "Chew, plush & interactive toys", sortOrder: 2, parentSlug: "dogs" },
  { name: "Grooming", slug: "dogs-grooming", description: "Shampoo, brushes & paw care", sortOrder: 3, parentSlug: "dogs" },
  { name: "Walk Essentials", slug: "dogs-walk", description: "Collars, leashes & harnesses", sortOrder: 4, parentSlug: "dogs" },
  { name: "Beds & Mats", slug: "dogs-beds", description: "Comfortable beds & mats", sortOrder: 5, parentSlug: "dogs" },
  { name: "Clothing", slug: "dogs-clothing", description: "Jackets, shirts & dresses", sortOrder: 6, parentSlug: "dogs" },

  { name: "Food", slug: "cats-food", description: "Dry, wet & kitten food", sortOrder: 0, parentSlug: "cats" },
  { name: "Treats", slug: "cats-treats", description: "Meaty, crunchy & creamy treats", sortOrder: 1, parentSlug: "cats" },
  { name: "Litter & Accessories", slug: "cats-litter", description: "Litter, trays & odour removal", sortOrder: 2, parentSlug: "cats" },
  { name: "Toys", slug: "cats-toys", description: "Catnip, plush & interactive toys", sortOrder: 3, parentSlug: "cats" },
  { name: "Health & Care", slug: "cats-health", description: "Dental, grooming & wellness", sortOrder: 4, parentSlug: "cats" },
  { name: "Beds & Furniture", slug: "cats-beds", description: "Beds, mats, trees & scratchers", sortOrder: 5, parentSlug: "cats" },
]

const subSubcategories: { name: string; slug: string; description: string | null; sortOrder: number; parentSlug: string }[] = [
  { name: "Dry Food", slug: "dogs-food-dry", description: "Complete & balanced kibble", sortOrder: 0, parentSlug: "dogs-food" },
  { name: "Wet Food", slug: "dogs-food-wet", description: "Gravy, pâté & chunks", sortOrder: 1, parentSlug: "dogs-food" },
  { name: "Puppy Food", slug: "dogs-food-puppy", description: "Specially formulated for puppies", sortOrder: 2, parentSlug: "dogs-food" },
  { name: "Prescription Food", slug: "dogs-food-prescription", description: "Veterinary diet food", sortOrder: 3, parentSlug: "dogs-food" },

  { name: "Biscuits & Cookies", slug: "dogs-treats-biscuits", description: "Crunchy baked treats", sortOrder: 0, parentSlug: "dogs-treats" },
  { name: "Dental Treats", slug: "dogs-treats-dental", description: "Teeth-cleaning chews", sortOrder: 1, parentSlug: "dogs-treats" },
  { name: "Meaty Treats", slug: "dogs-treats-meaty", description: "Jerky, sticks & meaty bites", sortOrder: 2, parentSlug: "dogs-treats" },

  { name: "Chew Toys", slug: "dogs-toys-chew", description: "Durable chews & bones", sortOrder: 0, parentSlug: "dogs-toys" },
  { name: "Plush Toys", slug: "dogs-toys-plush", description: "Soft & cuddly toys", sortOrder: 1, parentSlug: "dogs-toys" },
  { name: "Interactive Toys", slug: "dogs-toys-interactive", description: "Puzzle & treat-dispensing toys", sortOrder: 2, parentSlug: "dogs-toys" },
  { name: "Fetch Toys", slug: "dogs-toys-fetch", description: "Balls, frisbees & launchers", sortOrder: 3, parentSlug: "dogs-toys" },

  { name: "Shampoo & Conditioner", slug: "dogs-grooming-shampoo", description: "Coat care & cleaning", sortOrder: 0, parentSlug: "dogs-grooming" },
  { name: "Brushes & Combs", slug: "dogs-grooming-brushes", description: "Grooming tools & deshedding", sortOrder: 1, parentSlug: "dogs-grooming" },
  { name: "Tick & Flea", slug: "dogs-grooming-flea", description: "Prevention & treatment", sortOrder: 2, parentSlug: "dogs-grooming" },
  { name: "Paw Care", slug: "dogs-grooming-paw", description: "Balms, wipes & protectors", sortOrder: 3, parentSlug: "dogs-grooming" },

  { name: "Dry Food", slug: "cats-food-dry", description: "Crunchy kibble for cats", sortOrder: 0, parentSlug: "cats-food" },
  { name: "Wet Food", slug: "cats-food-wet", description: "Gravy, mousse & shreds", sortOrder: 1, parentSlug: "cats-food" },
  { name: "Kitten Food", slug: "cats-food-kitten", description: "Specially for kittens", sortOrder: 2, parentSlug: "cats-food" },
]

async function seedCategories() {
  console.log("Seeding root categories...")
  for (const cat of rootCategories) {
    await ensureCategory(cat.name, cat.slug, cat.description, cat.sortOrder)
  }

  console.log("\nSeeding subcategories...")
  for (const cat of subcategories) {
    await ensureCategory(cat.name, cat.slug, cat.description, cat.sortOrder, cat.parentSlug)
  }

  console.log("\nSeeding sub-subcategories...")
  for (const cat of subSubcategories) {
    await ensureCategory(cat.name, cat.slug, cat.description, cat.sortOrder, cat.parentSlug)
  }

  console.log("\nCategory seed complete.")
}

seedCategories()
  .then(() => {
    console.log("Done.")
    process.exit(0)
  })
  .catch((e) => {
    console.error("Category seed failed:", e)
    process.exit(1)
  })
