import { Suspense } from "react"
import Link from "next/link"
import { TruckIcon } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { OrderTrackForm } from "@/components/root/order-track-form"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"

async function AuthHint() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return null

  return (
    <div className="mt-4 text-center">
      <Button variant="link" asChild className="text-sm text-muted-foreground">
        <Link href="/user/orders">View my orders</Link>
      </Button>
    </div>
  )
}

export default function TrackDeliveryPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Track your order
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Enter your order number and email to view your order status.
        </p>
      </div>

      <Card>
        <CardContent className="p-5">
          <Suspense fallback={null}>
            <OrderTrackForm />
            <AuthHint />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  )
}
