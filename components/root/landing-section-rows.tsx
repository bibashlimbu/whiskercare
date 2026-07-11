import Link from "next/link"
import { ProductCard } from "@/components/root/product-card"
import { LandingSectionCarousel } from "@/components/root/landing-section-carousel"
import type { LandingSectionPublic } from "@/db/query/landing-sections"

type LandingSectionRowsProps = {
  sections: LandingSectionPublic[]
}

const gridColsClass: Record<number, string> = {
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
  5: "lg:grid-cols-5",
}

export function LandingSectionRows({ sections }: LandingSectionRowsProps) {
  if (sections.length === 0) return null

  return (
    <>
      {sections.map((section) => (
        <section key={section.id}>
          <div className="mx-auto max-w-7xl px-4 pt-14 md:pt-16">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-foreground md:text-2xl">
                  {section.title}
                </h2>
                {section.subtitle && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {section.subtitle}
                  </p>
                )}
              </div>
              <Link
                href="/shop"
                className="shrink-0 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                View all
              </Link>
            </div>

            {section.displayMode === "carousel" ? (
              <LandingSectionCarousel columns={section.columns} products={section.products} />
            ) : (
              <div className={`grid grid-cols-2 gap-4 sm:grid-cols-3 ${gridColsClass[section.columns] ?? "lg:grid-cols-5"}`}>
                {section.products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </section>
      ))}
    </>
  )
}
