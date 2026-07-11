import Link from "next/link"

import { ProductCard } from "@/components/root/product-card"
import type { ProductRow } from "@/db/query/products"

type RelatedProductsProps = {
  products: ProductRow[]
}

export function RelatedProducts({ products }: RelatedProductsProps) {
  if (products.length === 0) return null

  return (
    <section>
      <h2 className="mb-6 text-xl font-semibold tracking-tight text-foreground">
        You may also like
      </h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  )
}
