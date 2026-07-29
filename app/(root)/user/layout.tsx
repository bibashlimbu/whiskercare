import { Suspense } from "react"
import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { UserSidebar } from "@/components/user/layout/user-sidebar"

async function UserAuthGuard({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) return redirect("/login")
  return <>{children}</>
}

export default function UserLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Suspense fallback={null}>
      <UserAuthGuard>
        <div className="mx-auto flex w-full max-w-7xl">
          <UserSidebar />
          <main className="flex-1 min-w-0">
            <div className="px-4 py-8 md:px-6 md:py-10">
              {children}
            </div>
          </main>
        </div>
      </UserAuthGuard>
    </Suspense>
  )
}
