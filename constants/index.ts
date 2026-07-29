import { AdminSidebarData } from "@/types"
import { BarChart3Icon, Building2Icon, CalendarCheckIcon, FileText, HeartIcon, LayoutDashboard, LayersIcon, LogInIcon, MenuIcon, PackageIcon, PieChart, ScissorsIcon, Send, ShoppingCartIcon, StethoscopeIcon, TruckIcon, UserIcon } from "lucide-react"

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
        {
            title: "Navigation",
            url: "/admin/navigation",
            icon: MenuIcon,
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
    booking: [
        {
            title: "Services",
            url: "/admin/services",
            icon: StethoscopeIcon,
        },
        {
            title: "Providers",
            url: "/admin/providers",
            icon: ScissorsIcon,
        },
        {
            title: "Bookings",
            url: "/admin/bookings",
            icon: CalendarCheckIcon,
        },
        {
            title: "Reports",
            url: "/admin/reports",
            icon: BarChart3Icon,
        },
    ],
    orders: [
        {
            title: "Orders",
            url: "/admin/orders",
            icon: ShoppingCartIcon,
        },
        {
            title: "Reports",
            url: "/admin/orders/reports",
            icon: BarChart3Icon,
        },
        {
            title: "Shipping",
            url: "/admin/shipping",
            icon: TruckIcon,
        },
    ],
    marketing: [
        {
            title: "Marketing",
            url: "/admin/marketing",
            icon: Send,
        },
    ],
}

export const actionLinks = [
    { label: "Track Delivery", icon: TruckIcon, href: "/track-delivery" },
    { label: "Wishlist", icon: HeartIcon, href: "/user/wishlist" },
    { label: "Login", icon: LogInIcon, href: "/login" },
]

export const BASE_UPLOAD_DIR = "public/upload"