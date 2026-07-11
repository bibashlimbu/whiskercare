export function getGuestWishlist(): string[] {
  if (typeof window === "undefined") return []
  try {
    return JSON.parse(localStorage.getItem("wishlist") || "[]")
  } catch {
    return []
  }
}

export function setGuestWishlist(ids: string[]): void {
  localStorage.setItem("wishlist", JSON.stringify(ids))
  window.dispatchEvent(new CustomEvent("wishlist-updated"))
}

export function toggleGuestWishlist(productId: string): string[] {
  const ids = getGuestWishlist()
  const index = ids.indexOf(productId)
  if (index >= 0) {
    ids.splice(index, 1)
  } else {
    ids.push(productId)
  }
  setGuestWishlist(ids)
  return ids
}

export function isInGuestWishlist(productId: string): boolean {
  return getGuestWishlist().includes(productId)
}
