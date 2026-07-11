import Link from "next/link"
import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { HeartIcon } from "lucide-react"

import { auth } from "@/lib/auth"
import { getWishlistProducts } from "@/db/query/wishlist"
import { ProductCard } from "@/components/root/product-card"
import { Button } from "@/components/ui/button"

export default async function WishlistPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect("/login")

  const items = await getWishlistProducts(session.user.id)

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 pt-0">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          My Wishlist
        </h1>
        {items.length > 0 && (
          <span className="rounded-full bg-muted px-3 py-1 text-sm text-muted-foreground">
            {items.length} {items.length === 1 ? "item" : "items"}
          </span>
        )}
      </div>

      {items.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <ProductCard key={item.productId} product={item.product} />
          ))}
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border py-20 text-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-muted">
            <HeartIcon className="size-8 text-muted-foreground/60" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Your wishlist is empty</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Save your favorite products by tapping the heart icon.
            </p>
          </div>
          <Button asChild>
            <Link href="/shop">Browse products</Link>
          </Button>
        </div>
      )}
    </div>
  )
}
