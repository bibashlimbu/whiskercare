"use client"

import { useState } from "react"
import { UserReviewsList } from "@/components/user/user-reviews-list"
import type { ReviewWithProduct } from "@/db/query/reviews"

type Props = {
  reviews: ReviewWithProduct[]
}

export function UserReviewsListWrapper({ reviews }: Props) {
  const [items, setItems] = useState(reviews)

  return (
    <UserReviewsList
      reviews={items}
      onRemoved={(id) => setItems((prev) => prev.filter((r) => r.id !== id))}
    />
  )
}
