import Link from "next/link"
import type { RootCategory } from "@/db/query/category"

const fallbackGradients = [
  "from-primary/80 to-primary/60",
  "from-chart-2/80 to-chart-2/60",
  "from-chart-3/80 to-chart-3/60",
  "from-chart-4/80 to-chart-4/60",
  "from-chart-5/80 to-chart-5/60",
  "from-secondary-foreground/30 to-secondary-foreground/20",
]

export function CategorySection({ categories }: { categories: RootCategory[] }) {
  if (categories.length === 0) return null

  return (
    <section className="bg-secondary">
      <div className="mx-auto max-w-7xl px-4 pt-14 md:pt-16">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
          {categories.map(({ name, slug, description, image }, index) => (
            <Link
              key={slug}
              href={`/${slug}`}
              className="group relative flex min-h-40 items-end overflow-hidden rounded-xl transition-all duration-200 hover:-translate-y-1 hover:shadow-md md:min-h-48"
            >
              {image ? (
                <div
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-300 group-hover:scale-105"
                  style={{ backgroundImage: `url(${image})` }}
                />
              ) : (
                <div
                  className={`absolute inset-0 bg-linear-to-br ${fallbackGradients[index % fallbackGradients.length]}`}
                />
              )}
              <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
              <div className="relative z-10 flex w-full flex-col gap-1 p-4 md:p-5">
                <p className="text-sm font-semibold text-primary-foreground md:text-base">
                  {name}
                </p>
                {description && (
                  <p className="text-xs text-primary-foreground/70 leading-relaxed line-clamp-2">
                    {description}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
