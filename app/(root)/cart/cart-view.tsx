"use client"

import Link from "next/link"
import Image from "next/image"
import { ShoppingBagIcon, Trash2Icon, MinusIcon, PlusIcon, ImageIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { useCart } from "@/components/root/cart-context"

export function CartView() {
  const { items, count, subtotal, isLoading, updateQuantity, removeItem } = useCart()

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <div className="h-8 w-48 animate-pulse rounded-md bg-muted" />
        <div className="space-y-4">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex gap-4 animate-pulse">
              <div className="h-24 w-24 rounded-lg bg-muted" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 rounded bg-muted" />
                <div className="h-3 w-1/2 rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <ShoppingBagIcon className="size-16 text-muted-foreground/30" />
        <p className="text-lg font-medium text-muted-foreground">Your cart is empty</p>
        <p className="text-sm text-muted-foreground">
          Add some items to your cart to get started.
        </p>
        <Button asChild className="rounded-full">
          <Link href="/shop">Continue Shopping</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:gap-10">
      <div className="flex-1">
        <p className="mb-4 text-sm text-muted-foreground">
          {count} {count === 1 ? "item" : "items"} in your cart
        </p>
        <div className="flex flex-col gap-4">
          {items.map((item) => {
            const price = item.salePrice ?? item.unitPrice
            return (
              <div
                key={item.id}
                className="flex gap-4 rounded-xl border border-border bg-card p-4"
              >
                <div className="relative size-24 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {item.productImage ? (
                    <Image
                      fill
                      src={item.productImage}
                      alt={item.productName}
                      className="object-cover"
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
                    <p className="mt-1 text-sm font-medium text-foreground">
                      ₹{price.toFixed(2)}
                      {item.salePrice && (
                        <span className="ml-2 text-xs text-muted-foreground line-through">
                          ₹{item.unitPrice.toFixed(2)}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center gap-1 rounded-md border border-border">
                      <button
                        type="button"
                        disabled={item.quantity <= 1}
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="flex size-8 items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30"
                      >
                        <MinusIcon className="size-3.5" />
                      </button>
                      <span className="flex w-8 items-center justify-center text-sm font-medium">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.stockQuantity}
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="flex size-8 items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30"
                      >
                        <PlusIcon className="size-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold">
                        ₹{(price * item.quantity).toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="text-muted-foreground transition-colors hover:text-destructive"
                        aria-label="Remove item"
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

      <div className="w-full shrink-0 lg:w-80">
        <div className="sticky top-24 rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-semibold text-foreground">Order Summary</h2>
          <Separator className="my-4" />
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Subtotal ({count} items)</span>
            <span className="font-medium">₹{subtotal.toFixed(2)}</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Shipping</span>
            <span className="text-muted-foreground">Calculated at checkout</span>
          </div>
          <Separator className="my-4" />
          <div className="flex items-center justify-between">
            <span className="text-base font-semibold">Total</span>
            <span className="text-lg font-bold">₹{subtotal.toFixed(2)}</span>
          </div>
          <Button className="mt-6 w-full rounded-full" size="lg" asChild>
            <Link href="/checkout">Proceed to Checkout</Link>
          </Button>
          <Button variant="ghost" className="mt-2 w-full rounded-full" asChild>
            <Link href="/shop">Continue Shopping</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
