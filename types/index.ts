// --- Navigation Types ---
export type NavigationSection = {
    label: string;
    href: string;
};

type NavMainItem = {
    title: string;
    url: string;
    icon: React.ComponentType;
    isActive?: boolean;
    items?: {
        title: string;
        url: string;
    }[];
};

export type AdminSidebarData = {
    dashboard: NavMainItem[];
    pages: NavMainItem[];
    catalog: NavMainItem[];
    booking: NavMainItem[];
    orders: NavMainItem[];
    marketing: NavMainItem[];
}

// --- Hero Carousel Types ---
export type HeroSlideStatus = "published" | "draft" | "scheduled"

export type HeroSlide = {
    id: string
    title: string
    subtitle: string
    status: HeroSlideStatus
    publishAt: string | null
    order: number
    href: string
    desktopImage: string
    mobileImage: string
    eyebrow: string
    ctaLabel: string
}

export type HeroCarouselSettings = {
    autoplay: boolean
    loop: boolean
    showArrows: boolean
    showDots: boolean
    intervalMs: number
}

export type HeroCarouselState = HeroCarouselSettings & {
    id: string
    name: string
    isActive: boolean
}
