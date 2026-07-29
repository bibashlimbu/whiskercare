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
  getMyWishlistEntries,
} from "@/actions/wishlist"
import { toast } from "sonner"

type WishlistContextValue = {
  wishlistProductIds: string[]
  wishlistCount: number
  isLoading: boolean
  isInWishlist: (productId: string, variantId?: string | null) => boolean
  toggleWishlist: (productId: string, variantId?: string | null) => Promise<void>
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
  // productId → array of stored variantIds (null = no variant tracked)
  const [entries, setEntries] = useState<Record<string, (string | null)[]>>({})
  const [isLoading, setIsLoading] = useState(true)
  const prevUser = useRef<string | null>(null)
  const entriesRef = useRef(entries)
  entriesRef.current = entries

  const wishlistProductIds = Object.keys(entries)
  const wishlistCount = Object.values(entries).reduce((sum, arr) => sum + arr.length, 0)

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
          const dbEntries = await getMyWishlistEntries()
          setEntries(dbEntries)
        } else {
          const guestIds = getGuestWishlist()
          const guestEntries: Record<string, (string | null)[]> = {}
          for (const id of guestIds) {
            guestEntries[id] = [null]
          }
          setEntries(guestEntries)
        }
      } catch {
        setEntries({})
      } finally {
        setIsLoading(false)
      }
      prevUser.current = user?.id ?? null
    }

    loadWishlist()
  }, [user?.id])

  useEffect(() => {
    const handler = async () => {
      if (user) {
        try {
          const dbEntries = await getMyWishlistEntries()
          setEntries(dbEntries)
        } catch {
          // ignore
        }
      } else {
        const guestIds = getGuestWishlist()
        const guestEntries: Record<string, (string | null)[]> = {}
        for (const id of guestIds) {
          guestEntries[id] = [null]
        }
        setEntries(guestEntries)
      }
    }

    handler()
    window.addEventListener("wishlist-updated", handler)
    return () => window.removeEventListener("wishlist-updated", handler)
  }, [user])

  const isInWishlist = useCallback(
    (productId: string, variantId?: string | null) => {
      const variants = entries[productId]
      if (!variants) return false
      // If no variantId passed, check if product has any entry at all
      if (variantId === undefined) return variants.length > 0
      // Check if this specific variant is in the array
      return variants.includes(variantId ?? null)
    },
    [entries],
  )

  const toggleWishlist = useCallback(
    async (productId: string, variantId?: string | null) => {
      if (!user) {
        const updated = toggleGuestWishlist(productId)
        const guestEntries: Record<string, (string | null)[]> = {}
        for (const id of updated) {
          guestEntries[id] = [null]
        }
        setEntries(guestEntries)
        return
      }

      const targetVariant = variantId ?? null
      const prevEntries = entriesRef.current
      const prevVariants = prevEntries[productId] ?? []
      const isCurrentlyIn = prevVariants.includes(targetVariant)

      if (isCurrentlyIn) {
        // Optimistic remove this specific variant
        setEntries((prev) => {
          const prevArr = prev[productId] ?? []
          const nextArr = prevArr.filter((v) => v !== targetVariant)
          if (nextArr.length === 0) {
            const next = { ...prev }
            delete next[productId]
            return next
          }
          return { ...prev, [productId]: nextArr }
        })
      } else {
        // Optimistic add this variant
        setEntries((prev) => ({
          ...prev,
          [productId]: [...(prev[productId] ?? []), targetVariant],
        }))
      }

      try {
        await toggleDbWishlistItem(productId, variantId)
      } catch {
        // Rollback
        setEntries((prev) => {
          if (isCurrentlyIn) {
            // Was in → restore it
            return { ...prev, [productId]: prevVariants }
          } else {
            // Was not in → remove the optimistic add
            const prevArr = prev[productId] ?? []
            const nextArr = prevArr.filter((v) => v !== targetVariant)
            if (nextArr.length === 0) {
              const next = { ...prev }
              delete next[productId]
              return next
            }
            return { ...prev, [productId]: nextArr }
          }
        })
        toast.error("Failed to update wishlist")
      }
    },
    [user],
  )

  return (
    <WishlistContext.Provider
      value={{ wishlistProductIds, wishlistCount, isLoading, isInWishlist, toggleWishlist }}
    >
      {children}
    </WishlistContext.Provider>
  )
}
