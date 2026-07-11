import { AdminSidebarData } from "@/types"
import { Building2Icon, FileText, HeartIcon, LayoutDashboard, LayersIcon, LogInIcon, PackageIcon, PieChart, TruckIcon, UserIcon } from "lucide-react"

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
                {
                    title: "Hot Picks",
                    url: "/admin/hot-picks"
                },
                {
                    title: "Landing Sections",
                    url: "/admin/landing-sections"
                },
            ]
        },
    ],
    catalog: [
        {
            title: "Products",
            url: "/admin/products",
            icon: PackageIcon,
        },
        {
            title: "Categories",
            url: "/admin/categories",
            icon: LayersIcon,
        },
        {
            title: "Brands",
            url: "/admin/brands",
            icon: Building2Icon,
        },
    ],
}

export const actionLinks = [
    { label: "Track Delivery", icon: TruckIcon, href: "/track-delivery" },
    { label: "Wishlist", icon: HeartIcon, href: "/user/wishlist" },
    { label: "Login", icon: LogInIcon, href: "/login" },
]

export const BASE_UPLOAD_DIR = "public/upload"