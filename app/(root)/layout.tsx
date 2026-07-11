import { Suspense } from "react"
import { Header } from "@/components/root/layout/header";
import { CartProvider } from "@/components/root/cart-context";
import { getActiveCategoryTree } from "@/db/query/category";

async function HeaderWithCategories() {
    const categories = await getActiveCategoryTree();
    return <Header categories={categories} />;
}

function HeaderFallback() {
    return (
        <header className="sticky top-0 z-50 bg-primary text-primary-foreground shadow-sm">
            <div className="h-1 bg-primary-foreground/20" />
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 md:gap-6 md:py-3">
                <div className="flex items-center gap-2 md:gap-3">
                    <div className="size-8 rounded-md bg-primary-foreground/20" />
                </div>
                <div className="text-lg font-bold tracking-tight">WhiskerCare</div>
                <div className="size-8 rounded-full bg-primary-foreground/20" />
            </div>
        </header>
    );
}

export default async function FrontendLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <CartProvider>
            <Suspense fallback={<HeaderFallback />}>
                <HeaderWithCategories />
            </Suspense>
            <main className="flex-1">{children}</main>
        </CartProvider>
    );
}
