import type { CategoryNode } from "@/db/query/category"

export interface NavLink {
  label: string
  href: string
  isNew?: boolean
}

export function buildNavItems(nodes: CategoryNode[]): NavItem[] {
  return nodes.map((node) => {
    const item: NavItem = {
      label: node.name,
      href: `/shop?category=${node.slug}`,
    }

    if (node.children.length > 0) {
      item.columns = node.children.map((child) => ({
        title: child.name,
        links: child.children.length > 0
          ? child.children.map((grandchild) => ({
            label: grandchild.name,
            href: `/shop?category=${grandchild.slug}`,
          }))
          : [{ label: `All ${child.name}`, href: `/shop?category=${child.slug}` }],
      }))
    }

    if (node.description || node.image) {
      item.featured = {
        title: `Everything for Your ${node.name}`,
        href: `/shop?category=${node.slug}`,
        description: node.description || `Shop all ${node.name.toLowerCase()} products.`,
      }
    }

    return item
  })
}

export interface NavColumn {
  title: string
  links: NavLink[]
}

export interface NavItem {
  label: string
  href: string
  columns?: NavColumn[]
  featured?: {
    title: string
    href: string
    description: string
  }
}

export const navItems: NavItem[] = [
  {
    label: "Cats",
    href: "/cats",
    featured: {
      title: "Everything for Your Cat",
      href: "/cats",
      description: "Food, litter, toys, and health essentials — all in one place.",
    },
    columns: [
      {
        title: "Cat Food & Treats",
        links: [
          { label: "Dry Food", href: "/cats/dry-food" },
          { label: "Wet Food", href: "/cats/wet-food" },
          { label: "Kitten Food", href: "/cats/kitten-food", isNew: true },
          { label: "Treats", href: "/cats/treats" },
          { label: "Prescription Diet", href: "/cats/prescription-diet" },
        ],
      },
      {
        title: "Litter Supplies",
        links: [
          { label: "Litter", href: "/cats/litter" },
          { label: "Litter Boxes & Toilets", href: "/cats/litter-boxes" },
          { label: "Waste Disposal", href: "/cats/waste-disposal" },
          { label: "Cleaning & Deodorizers", href: "/cats/cleaning" },
        ],
      },
      {
        title: "Health & Wellness",
        links: [
          { label: "Consult a Vet", href: "/consult-vet" },
          { label: "Fleas & Ticks", href: "/cats/fleas-ticks" },
          { label: "Grooming Supplies", href: "/cats/grooming" },
          { label: "Cat Medicines", href: "/cats/medicines" },
        ],
      },
      {
        title: "Accessories",
        links: [
          { label: "Toys", href: "/cats/toys" },
          { label: "Bowls & Feeders", href: "/cats/bowls" },
          { label: "Collars & Leashes", href: "/cats/collars" },
          { label: "Beds, Mats & Tents", href: "/cats/beds" },
          { label: "Carriers & Travel", href: "/cats/carriers" },
        ],
      },
    ],
  },
  {
    label: "Dogs",
    href: "/dogs",
    featured: {
      title: "Everything for Your Dog",
      href: "/dogs",
      description: "Food, treats, toys, and wellness — tail-wagging good.",
    },
    columns: [
      {
        title: "Dog Food",
        links: [
          { label: "Puppy Corner", href: "/dogs/puppy" },
          { label: "Dry Food", href: "/dogs/dry-food" },
          { label: "Wet Food", href: "/dogs/wet-food" },
          { label: "Fresh Food", href: "/dogs/fresh-food", isNew: true },
          { label: "Prescription Diet", href: "/dogs/prescription-diet" },
        ],
      },
      {
        title: "Treats & Chews",
        links: [
          { label: "Biscuits & Cookies", href: "/dogs/biscuits" },
          { label: "Bones & Chews", href: "/dogs/bones" },
          { label: "Dental Treats", href: "/dogs/dental-treats" },
          { label: "Jerky Treats", href: "/dogs/jerky" },
          { label: "Training Treats", href: "/dogs/training-treats" },
        ],
      },
      {
        title: "Health & Wellness",
        links: [
          { label: "Fleas & Ticks", href: "/dogs/fleas-ticks" },
          { label: "Grooming Supplies", href: "/dogs/grooming" },
          { label: "Training & Waste Disposal", href: "/dogs/training" },
          { label: "Dog Medicines", href: "/dogs/medicines" },
        ],
      },
      {
        title: "Accessories",
        links: [
          { label: "Collars, Leashes & Harnesses", href: "/dogs/collars" },
          { label: "Bowls & Feeders", href: "/dogs/bowls" },
          { label: "Toys", href: "/dogs/toys" },
          { label: "Clothes & Accessories", href: "/dogs/clothes" },
          { label: "Beds, Mats & Tents", href: "/dogs/beds" },
          { label: "Carriers & Travel", href: "/dogs/carriers" },
        ],
      },
    ],
  },
  {
    label: "Birds",
    href: "/birds",
  },
  {
    label: "Pharmacy",
    href: "/pharmacy",
    columns: [
      {
        title: "Preventive Care",
        links: [
          { label: "Dewormers", href: "/pharmacy/dewormers" },
          { label: "Tick & Flea", href: "/pharmacy/tick-flea" },
        ],
      },
      {
        title: "System Wise",
        links: [
          { label: "Skin Care", href: "/pharmacy/skin-care" },
          { label: "Eye & Ear Care", href: "/pharmacy/eye-ear" },
          { label: "Joint Care", href: "/pharmacy/joint-care" },
          { label: "Liver Care", href: "/pharmacy/liver" },
          { label: "Cardiac Care", href: "/pharmacy/cardiac" },
          { label: "Kidney Care", href: "/pharmacy/kidney" },
          { label: "Digestive Care", href: "/pharmacy/digestive" },
          { label: "Respiratory Care", href: "/pharmacy/respiratory" },
        ],
      },
      {
        title: "Supplements",
        links: [
          { label: "Skin & Coat", href: "/pharmacy/skin-coat" },
          { label: "Multivitamins", href: "/pharmacy/multivitamins" },
          { label: "Calcium Supplements", href: "/pharmacy/calcium" },
          { label: "Appetite Stimulants", href: "/pharmacy/appetite" },
        ],
      },
    ],
  },
  {
    label: "Shop by Breed",
    href: "/shop-by-breed",
    columns: [
      {
        title: "Popular Breeds",
        links: [
          { label: "Labrador Retriever", href: "/breed/labrador" },
          { label: "German Shepherd", href: "/breed/german-shepherd" },
          { label: "Golden Retriever", href: "/breed/golden-retriever" },
          { label: "Persian Cat", href: "/breed/persian-cat" },
          { label: "Siamese Cat", href: "/breed/siamese-cat" },
          { label: "Beagle", href: "/breed/beagle" },
          { label: "Poodle", href: "/breed/poodle" },
          { label: "Bulldog", href: "/breed/bulldog" },
        ],
      },
    ],
  },
  {
    label: "Consult Vet",
    href: "/consult-vet",
  },
]
