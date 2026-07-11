"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react"
import { useSession } from "@/lib/auth-client"
import { getGuestWishlist, setGuestWishlist, toggleGuestWishlist } from "@/lib/wishlist"
import {
  toggleWishlistItem as toggleDbWishlistItem,
  syncGuestWishlistWithDb,
  getMyWishlistProductIds,
} from "@/actions/wishlist"
import { toast } from "sonner"

type WishlistContextValue = {
  wishlistProductIds: string[]
  isLoading: boolean
  isInWishlist: (productId: string) => boolean
  toggleWishlist: (productId: string) => Promise<void>
}

const WishlistContext = createContext<WishlistContextValue | null>(null)

export function useWishlist() {
  const ctx = useContext(WishlistContext)
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider")
  return ctx
}

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession()
  const user = session?.user ?? null
  const [wishlistProductIds, setWishlistProductIds] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const prevUser = useRef<string | null>(null)

  useEffect(() => {
    const loadWishlist = async () => {
      setIsLoading(true)
      try {
        if (user) {
          if (prevUser.current === null && prevUser.current !== user.id) {
            const guestIds = getGuestWishlist()
            if (guestIds.length > 0) {
              await syncGuestWishlistWithDb(guestIds)
              setGuestWishlist([])
            }
          }
          const ids = await getMyWishlistProductIds()
          setWishlistProductIds(ids)
        } else {
          setWishlistProductIds(getGuestWishlist())
        }
      } catch {
        setWishlistProductIds([])
      } finally {
        setIsLoading(false)
      }
      prevUser.current = user?.id ?? null
    }

    loadWishlist()
  }, [user?.id])

  useEffect(() => {
    const handler = () => {
      if (!user) {
        setWishlistProductIds(getGuestWishlist())
      }
    }

    handler()
    window.addEventListener("wishlist-updated", handler)
    return () => window.removeEventListener("wishlist-updated", handler)
  }, [user])

  const isInWishlist = useCallback(
    (productId: string) => wishlistProductIds.includes(productId),
    [wishlistProductIds],
  )

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!user) {
        const updated = toggleGuestWishlist(productId)
        setWishlistProductIds(updated)
        return
      }

      // Optimistically toggle locally
      setWishlistProductIds((prev) =>
        prev.includes(productId)
          ? prev.filter((id) => id !== productId)
          : [...prev, productId],
      )

      try {
        await toggleDbWishlistItem(productId)
      } catch {
        // Rollback on failure
        setWishlistProductIds((prev) =>
          prev.includes(productId)
            ? prev.filter((id) => id !== productId)
            : [...prev, productId],
        )
        toast.error("Failed to update wishlist")
      }
    },
    [user],
  )

  return (
    <WishlistContext.Provider
      value={{ wishlistProductIds, isLoading, isInWishlist, toggleWishlist }}
    >
      {children}
    </WishlistContext.Provider>
  )
}
