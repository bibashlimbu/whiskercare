import { AppSidebar } from "@/components/admin/layout/app-sidebar";
import Header from "@/components/admin/layout/header";
// import { Header } from "@/components/root/layout/header";
// import Header from "@/components/admin/layout/header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function AdminLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    // const session = await auth.api.getSession({ headers: await headers() })
    // if (session?.user.role !== "admin") return redirect("/login");
    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <Header />
                <main className="flex flex-1 flex-col gap-4 p-6">
                    {children}
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}