import { Suspense } from "react"
import { redirect } from "next/navigation"
import { headers } from "next/headers"

import { auth } from "@/lib/auth"
import { getWishlistProducts } from "@/db/query/wishlist"
import { WishlistPageClient } from "@/components/user/wishlist-page-client"

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

async function WishlistContent({ searchParams }: Props) {
  const sp = await searchParams
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect("/login")

  const rawPage = sp.page ? Number(sp.page) : 1
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1

  const result = await getWishlistProducts(session.user.id, { page, pageSize: 5 })

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          My Wishlist
        </h1>
        {result.total > 0 && (
          <span className="rounded-full bg-muted px-3 py-1 text-sm text-muted-foreground">
            {result.total} {result.total === 1 ? "item" : "items"}
          </span>
        )}
      </div>

      <WishlistPageClient
        items={result.items}
        page={result.page}
        totalPages={result.totalPages}
        totalCount={result.total}
      />
    </div>
  )
}

export default function WishlistPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="flex flex-1 items-center justify-center py-20 text-muted-foreground">Loading...</div>}>
      <WishlistContent searchParams={searchParams} />
    </Suspense>
  )
}
