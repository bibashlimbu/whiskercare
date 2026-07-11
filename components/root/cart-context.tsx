"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useRef,
} from "react"
import { useSession } from "@/lib/auth-client"
import {
  getGuestCart,
  setGuestCart,
  addToGuestCart,
  type GuestCartItem,
} from "@/lib/cart"
import {
  syncGuestCartWithDb,
  getDbCart,
  addToDbCart,
  updateDbCartQuantity,
  removeFromDbCart,
  clearDbCart,
  enrichGuestCartItems,
} from "@/actions/cart"

type CartItemDisplay = {
  id: string
  productId: string
  variantId: string | null
  quantity: number
  productName: string
  productSlug: string
  productImage: string | null
  variantName: string | null
  unitPrice: number
  salePrice: number | null
  stockQuantity: number
}

type CartContextValue = {
  items: CartItemDisplay[]
  count: number
  subtotal: number
  isLoading: boolean
  addItem: (productId: string, variantId: string | null, quantity: number) => Promise<void>
  updateQuantity: (id: string, quantity: number) => Promise<void>
  removeItem: (id: string) => Promise<void>
  clearCart: () => Promise<void>
}

const CartContext = createContext<CartContextValue | null>(null)

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error("useCart must be used within CartProvider")
  return ctx
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession()
  const user = session?.user ?? null
  const [items, setItems] = useState<CartItemDisplay[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const prevUser = useRef<string | null>(null)

  // Load cart on mount / user change
  useEffect(() => {
    const loadCart = async () => {
      setIsLoading(true)
      try {
        if (user) {
          if (prevUser.current === null && prevUser.current !== user.id) {
            const guestCart = getGuestCart()
            if (guestCart.length > 0) {
              await syncGuestCartWithDb(guestCart)
              setGuestCart([])
            }
          }
          const dbItems = await getDbCart()
          setItems(dbItems)
        } else {
          // On logout, persist current DB items to guest cart so they survive logout
          if (prevUser.current !== null) {
            const guestItems: GuestCartItem[] = items.map((item) => ({
              productId: item.productId,
              variantId: item.variantId,
              quantity: item.quantity,
            }))
            setGuestCart(guestItems)
          }
          const guestCart = getGuestCart()
          const enriched = await enrichGuestCartItems(guestCart)
          setItems(enriched)
        }
      } catch {
        setItems([])
      } finally {
        setIsLoading(false)
      }
      prevUser.current = user?.id ?? null
    }

    loadCart()
  }, [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Listen for cart-updated events (from direct localStorage writes)
  useEffect(() => {
    const handler = async () => {
      if (!user) {
        setIsLoading(true)
        const guestCart = getGuestCart()
        const enriched = await enrichGuestCartItems(guestCart)
        setItems(enriched)
        setIsLoading(false)
      }
    }

    handler()
    window.addEventListener("cart-updated", handler)
    return () => window.removeEventListener("cart-updated", handler)
  }, [user])

  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = items.reduce(
    (sum, item) => sum + (item.salePrice ?? item.unitPrice) * item.quantity,
    0,
  )

  const addItem = useCallback(
    async (productId: string, variantId: string | null, quantity: number) => {
      if (user) {
        await addToDbCart(productId, variantId, quantity)
        const dbItems = await getDbCart()
        setItems(dbItems)
      } else {
        setIsLoading(true)
        const merged = addToGuestCart({ productId, variantId, quantity })
        const enriched = await enrichGuestCartItems(merged)
        setItems(enriched)
        setIsLoading(false)
      }
    },
    [user],
  )

  const updateQuantity = useCallback(
    async (id: string, quantity: number) => {
      if (user) {
        await updateDbCartQuantity(id, quantity)
        const dbItems = await getDbCart()
        setItems(dbItems)
      } else {
        const guestCart = getGuestCart()
        for (const item of guestCart) {
          if (item.productId + (item.variantId ?? "") === id) {
            if (quantity <= 0) {
              item.quantity = 0
            } else {
              item.quantity = quantity
            }
          }
        }
        const filtered = guestCart.filter((i) => i.quantity > 0)
        setGuestCart(filtered)
      }
    },
    [user],
  )

  const removeItem = useCallback(
    async (id: string) => {
      if (user) {
        await removeFromDbCart(id)
        setItems((prev) => prev.filter((item) => item.id !== id))
      } else {
        const guestCart = getGuestCart().filter(
          (item) => item.productId + (item.variantId ?? "") !== id,
        )
        setGuestCart(guestCart)
      }
    },
    [user],
  )

  const clearCart = useCallback(async () => {
    if (user) {
      await clearDbCart()
    } else {
      setGuestCart([])
    }
    setItems([])
  }, [user])

  return (
    <CartContext.Provider
      value={{ items, count, subtotal, isLoading, addItem, updateQuantity, removeItem, clearCart }}
    >
      {children}
    </CartContext.Provider>
  )
}
