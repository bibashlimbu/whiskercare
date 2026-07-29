import Link from "next/link"
import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { StarIcon } from "lucide-react"

import { auth } from "@/lib/auth"
import { getReviewsForUser } from "@/db/query/reviews"
import { Button } from "@/components/ui/button"
import { UserReviewsListWrapper } from "@/components/user/user-reviews-list-wrapper"

export default async function UserReviewsPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect("/login")

  const reviews = await getReviewsForUser(session.user.id)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          My Reviews
        </h1>
        {reviews.length > 0 && (
          <span className="rounded-full bg-muted px-3 py-1 text-sm text-muted-foreground">
            {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
          </span>
        )}
      </div>

      {reviews.length > 0 ? (
        <UserReviewsListWrapper reviews={reviews} />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border py-20 text-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-muted">
            <StarIcon className="size-8 text-muted-foreground/60" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">No reviews yet</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Share your thoughts on products you&apos;ve seen.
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
