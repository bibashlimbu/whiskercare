"use client"

import { useEffect, useRef } from "react"
import { useCart } from "@/components/root/cart-context"

type Props = {
  orderId: string
  sourceCartId: string | null
  orderStatus: string
  paymentMode: string
}

export function CartClearOnOrderReturn({
  orderId,
  sourceCartId,
  orderStatus,
  paymentMode,
}: Props) {
  const { clearCart } = useCart()
  const cleared = useRef(false)

  useEffect(() => {
    if (cleared.current) return
    cleared.current = true

    if (
      sourceCartId &&
      orderStatus === "confirmed" &&
      paymentMode === "upfront"
    ) {
      const key = `cart-cleared-${orderId}`
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1")
        clearCart()
      }
    }
  }, [orderId, sourceCartId, orderStatus, paymentMode, clearCart])

  return null
}
