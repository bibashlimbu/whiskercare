import { Suspense } from "react"
import { notFound } from "next/navigation"
import Link from "next/link"
import { headers } from "next/headers"

import { getProductBySlug, getRelatedProducts } from "@/db/query/products"
import { ProductPageClient } from "@/components/root/product-page-client"
import { RelatedProducts } from "@/components/root/related-products"
import { ProductReviewsSection } from "@/components/root/product-reviews-section"
import { RecordRecentlyViewed } from "@/components/root/record-recently-viewed"
import { BackButton } from "@/components/ui/back-button"
import { getReviewsForProduct, getReviewSummary, getUserReviewForProduct } from "@/db/query/reviews"
import { hasCompletedOrderForUser } from "@/db/query/orders"
import { auth } from "@/lib/auth"

type Props = {
  params: Promise<{ slug: string }>
}

async function ProductContent({ params }: { params: Props["params"] }) {
  const { slug } = await params
  const product = await getProductBySlug(slug)

  if (!product) {
    notFound()
  }

  const hasSale = product.minSalePrice !== null && Number(product.minSalePrice) < Number(product.minPrice)
  const discountPercent = hasSale
    ? Math.round((1 - Number(product.minSalePrice) / Number(product.minPrice)) * 100)
    : 0

  const relatedProducts = await getRelatedProducts(
    product.id,
    product.categories[0]?.id,
    product.brandId,
  )

  const [reviewSummary, productReviews] = await Promise.all([
    getReviewSummary(product.id),
    getReviewsForProduct(product.id),
  ])

  const session = await auth.api.getSession({ headers: await headers() })
  const userId = session?.user?.id
  const [userReview, canReview] = userId
    ? await Promise.all([
        getUserReviewForProduct(userId, product.id),
        hasCompletedOrderForUser(userId, product.id),
      ])
    : [null, false]

  return (
    <>
      <div className="mb-6 flex items-center gap-2">
        <BackButton />
        <div className="flex items-center gap-2">
          <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">Home</Link>
          <span className="text-sm text-muted-foreground">/</span>
          <span className="text-sm text-muted-foreground">{product.name}</span>
        </div>
      </div>

      <RecordRecentlyViewed productId={product.id} />

      <ProductPageClient
        productId={product.id}
        productName={product.name}
        images={product.images}
        variants={product.variants}
        currency={product.currency}
        brandName={product.brandName}
        tags={product.tags}
        hasSale={hasSale}
        discountPercent={discountPercent}
        description={product.description}
        features={product.features}
        moreInformation={product.moreInformation}
        reviewSummary={reviewSummary}
      />

      {relatedProducts.length > 0 && (
        <div className="mt-12">
          <RelatedProducts products={relatedProducts} />
        </div>
      )}

      <div className="mt-12">
        <ProductReviewsSection
          productId={product.id}
          summary={reviewSummary}
          reviews={productReviews}
          userReview={userReview}
          canReview={canReview}
        />
      </div>
    </>
  )
}

function ProductFallback() {
  return (
    <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
      <div className="aspect-square animate-pulse rounded-xl bg-muted" />
      <div className="flex flex-col gap-4">
        <div className="h-4 w-24 animate-pulse rounded bg-muted" />
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        <div className="h-6 w-32 animate-pulse rounded bg-muted" />
        <div className="h-20 w-full animate-pulse rounded bg-muted" />
        <div className="h-12 w-full animate-pulse rounded-full bg-muted" />
      </div>
    </div>
  )
}

export default function ProductPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Suspense fallback={<ProductFallback />}>
        <ProductContent params={params} />
      </Suspense>
    </div>
  )
}
