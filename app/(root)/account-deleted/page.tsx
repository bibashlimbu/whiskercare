import Link from "next/link"
import { Cat, HomeIcon, StoreIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

export default function AccountDeletedPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center justify-center min-h-[60svh] px-4 text-center">
      <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 mb-6">
        <Cat className="size-8 text-primary" />
      </div>

      <h1 className="text-2xl font-bold tracking-tight text-foreground mb-2">
        Account Deleted
      </h1>

      <p className="text-sm text-muted-foreground mb-8">
        Your account has been deleted and you have been signed out. Your order
        history, booking history, and reviews remain preserved for our records.
        We&apos;re sorry to see you go.
      </p>

      <div className="flex flex-col sm:flex-row gap-3">
        <Button variant="outline" asChild>
          <Link href="/">
            <HomeIcon className="size-4 mr-1.5" />
            Go Home
          </Link>
        </Button>
        <Button asChild>
          <Link href="/shop">
            <StoreIcon className="size-4 mr-1.5" />
            Browse Shop
          </Link>
        </Button>
      </div>
    </div>
  )
}
