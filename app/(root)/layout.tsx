import { Header } from "@/components/root/layout/header";

export default function FrontendLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <>
            <Header />
            <main className="flex-1">{children}</main>
        </>
    );
}
