"use client"

import { useEffect } from "react"

import { recordRecentView } from "@/actions/recently-viewed"

type Props = {
  productId: string
}

export function RecordRecentlyViewed({ productId }: Props) {
  useEffect(() => {
    recordRecentView(productId)
  }, [productId])

  return null
}
