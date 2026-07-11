import Link from "next/link"
import { Building2Icon } from "lucide-react"
import type { BrandRow } from "@/db/query/brands"

const fallbackColors = [
  "from-blue-500/10 to-blue-600/5",
  "from-emerald-500/10 to-emerald-600/5",
  "from-orange-500/10 to-orange-600/5",
  "from-rose-500/10 to-rose-600/5",
  "from-violet-500/10 to-violet-600/5",
  "from-teal-500/10 to-teal-600/5",
]

export function BrandSection({ brands }: { brands: BrandRow[] }) {
  if (brands.length === 0) return null

  return (
    <section>
      <div className="mx-auto max-w-7xl px-4 py-16 md:py-20">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
            Shop by Brand
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Explore products from top pet brands your furry friends will love.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {brands.map(({ name, slug, logo }, index) => (
            <Link
              key={slug}
              href={`/?brand=${slug}`}
              className="group flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-2 transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex size-20 items-center justify-center overflow-hidden rounded-lg md:size-24">
                {logo ? (
                  <div
                    className="size-full bg-contain bg-center bg-no-repeat transition-transform duration-300 group-hover:scale-105"
                    style={{ backgroundImage: `url(${logo})` }}
                  />
                ) : (
                  <div
                    className={`flex size-full items-center justify-center bg-linear-to-br ${fallbackColors[index % fallbackColors.length]}`}
                  >
                    <Building2Icon className="size-10 text-muted-foreground/40" />
                  </div>
                )}
              </div>
              <span className="text-center text-sm font-medium text-foreground">
                {name}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
