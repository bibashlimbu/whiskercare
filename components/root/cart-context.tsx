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
  getCart,
  addToCart,
  updateCartItemQuantity,
  removeCartItem,
  clearCart,
  mergeGuestCart,
  type CartWithItem,
} from "@/actions/cart"

type CartItemDisplay = CartWithItem

type CartContextValue = {
  cartId: string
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
  const [cartId, setCartId] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const prevUser = useRef<string | null>(null)

  useEffect(() => {
    const loadCart = async () => {
      setIsLoading(true)
      try {
        if (user && prevUser.current === null) {
          await mergeGuestCart()
        }
        const cartData = await getCart()
        setItems(cartData.items)
        setCartId(cartData.cartId)
      } catch {
        setItems([])
      } finally {
        setIsLoading(false)
      }
      prevUser.current = user?.id ?? null
    }

    loadCart()
  }, [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = items.reduce(
    (sum, item) => sum + (item.salePrice ?? item.unitPrice) * item.quantity,
    0,
  )

  const addItem = useCallback(
    async (productId: string, variantId: string | null, quantity: number) => {
      const result = await addToCart({ productId, variantId, quantity })
      if (!result.success) {
        throw new Error(result.message ?? "Failed to add to cart")
      }
      const cartData = await getCart()
      setItems(cartData.items)
      setCartId(cartData.cartId)
    },
    [],
  )

  const updateQuantity = useCallback(
    async (id: string, quantity: number) => {
      await updateCartItemQuantity({ cartItemId: id, quantity })
      const cartData = await getCart()
      setItems(cartData.items)
      setCartId(cartData.cartId)
    },
    [],
  )

  const removeItem = useCallback(
    async (id: string) => {
      await removeCartItem({ cartItemId: id })
      setItems((prev) => prev.filter((item) => item.id !== id))
    },
    [],
  )

  const handleClearCart = useCallback(async () => {
    await clearCart()
    setItems([])
    setCartId("")
  }, [])

  return (
    <CartContext.Provider
      value={{ cartId, items, count, subtotal, isLoading, addItem, updateQuantity, removeItem, clearCart: handleClearCart }}
    >
      {children}
    </CartContext.Provider>
  )
}
