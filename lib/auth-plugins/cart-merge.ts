import { BetterAuthPlugin } from "better-auth"
import { createAuthMiddleware } from "better-auth/api"
import { mergeGuestCartIntoUser } from "@/db/query/cart"

function parseCookie(header: string | null, name: string): string | null {
  if (!header) return null
  const match = header.split("; ").find((c) => c.startsWith(`${name}=`))
  return match ? decodeURIComponent(match.split("=")[1]) : null
}

export const cartMergePlugin: BetterAuthPlugin = {
  id: "cart-merge",
  hooks: {
    after: [
      {
        matcher(ctx) {
          return (ctx.path ?? "").includes("/sign-in")
        },
        handler: createAuthMiddleware(async (ctx) => {
          try {
            const request = ctx.request
            if (!request) return

            const cookieHeader = request.headers.get("cookie")
            const guestSessionId = parseCookie(cookieHeader, "wch_guest_cart")
            if (!guestSessionId) return

            const returned = ctx.context?.returned as
              | { user?: { id?: string } }
              | undefined
            const userId = returned?.user?.id
            if (!userId) return

            await mergeGuestCartIntoUser(userId, guestSessionId)
          } catch {
            // Client-side merge will handle this as a fallback
          }
        }),
      },
    ],
  },
}
