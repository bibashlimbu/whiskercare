import { CartView } from "./cart-view"

export default function CartPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold tracking-tight text-foreground md:text-3xl">
        Shopping Cart
      </h1>
      <CartView />
    </div>
  )
}
