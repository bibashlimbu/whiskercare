// --- Navigation Types ---
export type NavigationSection = {
    label: string;
    href: string;
};

type NavMainItem = {
    title: string;
    url: string;
    icon: React.ComponentType<any>;
    isActive?: boolean;
    items?: {
        title: string;
        url: string;
    }[];
};

export type AdminSidebarData = {
    dashboard: NavMainItem[];
    pages: NavMainItem[];
}
