import { eq, and, sql } from "drizzle-orm"
import Link from "next/link"

import { db } from "@/db"
import { product, productVariant, productImage } from "@/db/schema"
import { BuyNowCheckoutForm } from "@/components/root/buy-now-checkout-form"

type Props = {
  productId?: string
  variantId?: string
  quantity?: string
}

async function resolveBuyNowItem(
  productId: string,
  variantId: string,
) {
  const [row] = await db
    .select({
      productId: product.id,
      productName: product.name,
      currency: product.currency,
      productActive: product.isActive,
      variantId: productVariant.id,
      variantName: productVariant.name,
      price: productVariant.price,
      salePrice: productVariant.salePrice,
      stockQuantity: productVariant.stockQuantity,
      variantActive: productVariant.isActive,
      imageUrl: sql<string | null>`case when ${productImage.url} is not null then ${productImage.url} else null end`,
      imageAlt: productImage.alt,
    })
    .from(productVariant)
    .innerJoin(product, eq(productVariant.productId, product.id))
    .leftJoin(
      productImage,
      and(eq(productImage.productId, product.id), eq(productImage.isPrimary, true)),
    )
    .where(and(eq(productVariant.id, variantId), eq(product.id, productId)))
    .limit(1)

  return row ?? null
}

export async function BuyNowSummary({ productId, variantId, quantity }: Props) {
  if (!productId || !variantId || !quantity) {
    return (
      <div className="mt-12 flex flex-col items-center gap-4 text-center">
        <p className="text-sm text-muted-foreground">
          Missing product information. Please try again from the product page.
        </p>
        <Link
          href="/"
          className="text-sm font-medium text-primary underline underline-offset-4 hover:text-primary/80"
        >
          Continue Shopping
        </Link>
      </div>
    )
  }

  const parsedQty = Number(quantity)
  if (!Number.isInteger(parsedQty) || parsedQty < 1) {
    return (
      <div className="mt-12 flex flex-col items-center gap-4 text-center">
        <p className="text-sm text-muted-foreground">
          Invalid quantity. Please try again from the product page.
        </p>
        <Link
          href="/"
          className="text-sm font-medium text-primary underline underline-offset-4 hover:text-primary/80"
        >
          Continue Shopping
        </Link>
      </div>
    )
  }

  const item = await resolveBuyNowItem(productId, variantId)

  if (!item) {
    return (
      <div className="mt-12 flex flex-col items-center gap-4 text-center">
        <p className="text-sm text-muted-foreground">
          This product is no longer available.
        </p>
        <Link
          href="/"
          className="text-sm font-medium text-primary underline underline-offset-4 hover:text-primary/80"
        >
          Continue Shopping
        </Link>
      </div>
    )
  }

  if (!item.productActive || !item.variantActive) {
    return (
      <div className="mt-12 flex flex-col items-center gap-4 text-center">
        <p className="text-sm text-muted-foreground">
          This item is no longer available.
        </p>
        <Link
          href="/"
          className="text-sm font-medium text-primary underline underline-offset-4 hover:text-primary/80"
        >
          Continue Shopping
        </Link>
      </div>
    )
  }

  if (parsedQty > item.stockQuantity) {
    return (
      <div className="mt-12 flex flex-col items-center gap-4 text-center">
        <p className="text-sm text-muted-foreground">
          {item.stockQuantity === 0
            ? "This item is out of stock."
            : `Only ${item.stockQuantity} left in stock.`}
        </p>
        <Link
          href="/"
          className="text-sm font-medium text-primary underline underline-offset-4 hover:text-primary/80"
        >
          Continue Shopping
        </Link>
      </div>
    )
  }

  const unitPrice = Number(item.salePrice ?? item.price)
  const lineTotal = unitPrice * parsedQty
  const currency = item.currency ?? "INR"

  return (
    <BuyNowCheckoutForm
      productId={item.productId}
      variantId={item.variantId}
      quantity={parsedQty}
      productName={item.productName}
      variantName={item.variantName}
      imageUrl={item.imageUrl}
      imageAlt={item.imageAlt}
      unitPrice={unitPrice}
      lineTotal={lineTotal}
      currency={currency}
    />
  )
}
