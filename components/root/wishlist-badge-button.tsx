"use client"

import { useSyncExternalStore } from "react"
import Link from "next/link"
import { HeartIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useWishlist } from "@/components/root/wishlist-context"

export function WishlistBadgeButton() {
  const { wishlistProductIds, isLoading } = useWishlist()

  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )

  const count = isClient && !isLoading ? wishlistProductIds.length : 0

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="lg"
          asChild
          className="relative text-primary-foreground/70 hover:bg-white/15 hover:text-primary-foreground"
        >
          <Link href="/user/wishlist">
            <HeartIcon className="size-4 md:size-5" />
            {count > 0 && (
              <Badge
                variant="default"
                aria-hidden="true"
                className="absolute -top-1.5 -right-1.5 flex size-4.5 bg-background text-primary items-center justify-center rounded-full p-0 text-[9px] font-bold leading-none"
              >
                {count}
              </Badge>
            )}
            <span className="sr-only">Wishlist</span>
          </Link>
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        <p>Wishlist</p>
      </TooltipContent>
    </Tooltip>
  )
}
