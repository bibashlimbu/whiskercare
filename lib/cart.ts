export type GuestCartItem = {
  productId: string
  variantId: string | null
  quantity: number
}

export function getGuestCart(): GuestCartItem[] {
  if (typeof window === "undefined") return []
  try {
    return JSON.parse(localStorage.getItem("cart") || "[]")
  } catch {
    return []
  }
}

export function setGuestCart(items: GuestCartItem[]): void {
  localStorage.setItem("cart", JSON.stringify(items))
  window.dispatchEvent(new CustomEvent("cart-updated"))
}

export function addToGuestCart(item: GuestCartItem): GuestCartItem[] {
  const cart = getGuestCart()
  const index = cart.findIndex(
    (i) => i.productId === item.productId && i.variantId === item.variantId,
  )
  if (index >= 0) {
    cart[index].quantity += item.quantity
  } else {
    cart.push(item)
  }
  setGuestCart(cart)
  return cart
}

export function removeFromGuestCart(productId: string, variantId: string | null): GuestCartItem[] {
  const cart = getGuestCart().filter(
    (i) => !(i.productId === productId && i.variantId === variantId),
  )
  setGuestCart(cart)
  return cart
}

export function updateGuestCartQuantity(
  productId: string,
  variantId: string | null,
  quantity: number,
): GuestCartItem[] {
  const cart = getGuestCart()
  const index = cart.findIndex(
    (i) => i.productId === productId && i.variantId === variantId,
  )
  if (index >= 0) {
    if (quantity <= 0) {
      cart.splice(index, 1)
    } else {
      cart[index].quantity = quantity
    }
  }
  setGuestCart(cart)
  return cart
}

export function clearGuestCart(): void {
  localStorage.removeItem("cart")
  window.dispatchEvent(new CustomEvent("cart-updated"))
}
