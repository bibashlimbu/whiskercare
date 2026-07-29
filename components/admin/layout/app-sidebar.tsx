"use client"

import * as React from "react"
import { Cat } from "lucide-react"

import { NavGroup } from "@/components/admin/layout/nav-group"

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar"
import { ADMIN_DASHBOARD_DATA } from "@/constants"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <Cat className="size-4" />
          </div>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-semibold">WhiskerCare Hub</span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <NavGroup label="Applications" items={ADMIN_DASHBOARD_DATA.dashboard} />
        <NavGroup label="Pages" items={ADMIN_DASHBOARD_DATA.pages} />
        <NavGroup label="Catalog" items={ADMIN_DASHBOARD_DATA.catalog} />
        <NavGroup label="Services Booking" items={ADMIN_DASHBOARD_DATA.booking} />
        <NavGroup label="Orders" items={ADMIN_DASHBOARD_DATA.orders} />
        <NavGroup label="Marketing" items={ADMIN_DASHBOARD_DATA.marketing} />
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}
