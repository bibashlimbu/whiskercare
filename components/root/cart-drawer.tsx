"use client"

import { useSyncExternalStore } from "react"
import Link from "next/link"
import {
  ShoppingBagIcon,
  Trash2Icon,
  MinusIcon,
  PlusIcon,
  ShoppingCartIcon,
  ImageIcon,
} from "lucide-react"

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { useCart } from "./cart-context"
import Image from "next/image"

export function CartDrawerTrigger() {
  const { count, isLoading } = useCart()

  const isClient = useSyncExternalStore(
    () => () => { },
    () => true,
    () => false,
  )

  const displayCount = isClient && !isLoading ? count : 0

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="lg"
          className="relative text-primary-foreground/70 hover:bg-white/15 hover:text-primary-foreground"
        >
          <ShoppingCartIcon className="size-4 md:size-5" />
          {displayCount > 0 && (
            <Badge
              variant="default"
              className="absolute -top-1.5 -right-1.5 flex size-4.5 bg-background text-primary items-center justify-center rounded-full p-0 text-[9px] font-bold leading-none"
            >
              {displayCount}
            </Badge>
          )}
          <span className="sr-only">Cart</span>
        </Button>
      </SheetTrigger>
      <CartSheetContent />
    </Sheet>
  )
}

function CartSheetContent() {
  const { items, subtotal, isLoading, updateQuantity, removeItem } = useCart()

  return (
    <SheetContent className="flex w-full flex-col sm:max-w-md p-4">
      <SheetHeader className="p-0">
        <SheetTitle className="flex items-center gap-2">
          <ShoppingBagIcon className="size-5" />
          Shopping Cart
        </SheetTitle>
      </SheetHeader>

      {isLoading ? (
        <div className="flex flex-1 items-center justify-center">
          <p className="text-sm text-muted-foreground">Loading cart...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3">
          <ShoppingBagIcon className="size-12 text-muted-foreground/30" />
          <p className="text-sm text-muted-foreground">Your cart is empty</p>
          <Button variant="outline" asChild className="rounded-full">
            <Link href="/shop">Continue Shopping</Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="flex-1 -mx-6 overflow-y-auto px-6">
            <div className="flex flex-col gap-4 py-4">
              {items.map((item) => {
                const price = item.salePrice ?? item.unitPrice
                return (
                  <div key={item.id} className="flex gap-3">
                    <div className="size-20 relative shrink-0 overflow-hidden rounded-lg bg-muted">
                      {item.productImage ? (
                        <Image
                          fill
                          src={item.productImage}
                          alt={item.productName}
                          className="size-full object-cover"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center text-muted-foreground/30">
                          <ImageIcon className="size-6" />
                        </div>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <Link
                          href={`/products/${item.productSlug}`}
                          className="text-sm font-medium text-foreground hover:underline line-clamp-1"
                        >
                          {item.productName}
                        </Link>
                        {item.variantName && (
                          <p className="text-xs text-muted-foreground">{item.variantName}</p>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 rounded-md border border-border">
                          <button
                            type="button"
                            disabled={item.quantity <= 1}
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="flex size-7 items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30"
                          >
                            <MinusIcon className="size-3" />
                          </button>
                          <span className="flex w-7 items-center justify-center text-xs font-medium">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.stockQuantity === 0 || item.quantity >= item.stockQuantity}
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="flex size-7 items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30"
                          >
                            <PlusIcon className="size-3" />
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">
                            ₹{(price * item.quantity).toFixed(2)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2Icon className="size-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="pt-4">
            <Separator className="mb-4" />
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-medium text-foreground">Subtotal</span>
              <span className="text-lg font-bold">₹{subtotal.toFixed(2)}</span>
            </div>
            <Button className="w-full rounded-full" size="lg" asChild>
              <Link href="/checkout">Proceed to Checkout</Link>
            </Button>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Shipping and taxes calculated at checkout
            </p>
          </div>
        </>
      )}
    </SheetContent>
  )
}
