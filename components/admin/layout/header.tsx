"use client"

import { SidebarTrigger } from '@/components/ui/sidebar'
import { Separator } from '@/components/ui/separator'
import Breadcrumb from './bread-crumb'
import { NavUser } from './nav-user'
import { useSession } from '@/lib/auth-client'

function Header() {
    const { data: session } = useSession()

    const user = {
        name: session?.user?.name || "Admin User",
        email: session?.user?.email || "admin@example.com",
        avatar: session?.user?.image || "/avatars/avatar.jpg"
    }

    return (
        <header className="flex h-16 bg-sidebar shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
            <div className="flex flex-1 items-center gap-2 px-4">
                <SidebarTrigger className="-ml-1" />
                <Separator
                    orientation="vertical"
                    className="mr-2 data-vertical:h-4 data-vertical:self-auto"
                />
                <Breadcrumb />
                <div className="ml-auto">
                    <NavUser user={user} variant="header" />
                </div>
            </div>
        </header>
    )
}

export default Header;