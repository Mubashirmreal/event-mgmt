import { auth, isAuthDisabled } from "@/auth";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/ui/Sidebar";

/** Dashboard pages need DB + auth at request time — skip static prerender on build. */
export const dynamic = "force-dynamic";

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();

    if (!session?.user) {
        redirect("/login");
    }

    return (
        <div className="flex h-screen overflow-hidden bg-gray-50">
            {/* Sidebar */}
            <Sidebar user={session.user} demoMode={isAuthDisabled()} />

            {/* Main content */}
            <div className="flex flex-1 flex-col overflow-hidden">
                <main className="flex-1 overflow-y-auto p-6 lg:p-8">
                    {children}
                </main>
            </div>
        </div>
    );
}
