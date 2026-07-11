
import { Suspense } from "react"
import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { auth } from "@/lib/auth"

async function UserAuthGuard({ children }: { children: React.ReactNode }) {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session) return redirect("/login")
    return <>{children}</>
}

const UserLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <Suspense fallback={null}>
            <UserAuthGuard>
                <div>
                    {children}
                </div>
            </UserAuthGuard>
        </Suspense>
    )
}

export default UserLayout