import { AdminSidebarData } from "@/types"
import { FileText, HeadphonesIcon, LayoutDashboard, LogInIcon, PieChart, TruckIcon, UserIcon } from "lucide-react"

export const ADMIN_DASHBOARD_DATA: AdminSidebarData = {
    dashboard: [
        {
            title: "Dashboard",
            url: "/admin/dashboard",
            icon: LayoutDashboard
        },
        {
            title: "Analytics",
            url: "/admin/analytics",
            icon: PieChart
        },
    ],
    pages: [
        {
            title: "Home page",
            url: "/admin/home",
            icon: FileText,
            items: [
                {
                    title: "Hero Section",
                    url: "/admin/hero-section"
                },
            ]
        },
    ],
}

export const actionLinks = [
    { label: "Track Delivery", icon: TruckIcon, href: "/track-delivery" },
    { label: "Contact Us", icon: HeadphonesIcon, href: "/contact" },
    { label: "Login", icon: LogInIcon, href: "/login" },
]