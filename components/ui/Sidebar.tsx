"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
    LayoutDashboard,
    CalendarDays,
    Package,
    Users,
    FileText,
    LogOut,
} from "lucide-react";
import type { Session } from "next-auth";

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────
type SidebarUser = Session["user"];

interface SidebarProps {
    user: SidebarUser;
    demoMode?: boolean;
}

// ─────────────────────────────────────────────
// Nav items
// ─────────────────────────────────────────────
const NAV_ITEMS = [
    { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
    { href: "/dashboard/events", label: "Events", Icon: CalendarDays },
    { href: "/dashboard/inventory", label: "Inventory", Icon: Package },
    { href: "/dashboard/customers", label: "Customers", Icon: Users },
    { href: "/dashboard/quotations", label: "Quotations", Icon: FileText },
] as const;

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────
export function Sidebar({ user, demoMode = false }: SidebarProps) {
    const pathname = usePathname();

    function isActive(href: string) {
        if (href === "/dashboard") return pathname === "/dashboard";
        return pathname.startsWith(href);
    }

    return (
        <aside className="flex h-screen w-60 shrink-0 flex-col border-r border-gray-200 bg-white">
            {/* App name */}
            <div className="flex h-16 items-center border-b border-gray-200 px-5">
                <span className="text-base font-semibold tracking-tight text-gray-900">
                    Event&nbsp;Mgmt
                </span>
            </div>

            {/* Nav */}
            <nav className="flex-1 overflow-y-auto px-3 py-4">
                <ul className="space-y-0.5">
                    {NAV_ITEMS.map(({ href, label, Icon }) => {
                        const active = isActive(href);
                        return (
                            <li key={href}>
                                <Link
                                    href={href}
                                    className={[
                                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                                        active
                                            ? "bg-gray-100 text-gray-900"
                                            : "text-gray-500 hover:bg-gray-50 hover:text-gray-900",
                                    ].join(" ")}
                                >
                                    <Icon
                                        size={17}
                                        className={
                                            active
                                                ? "text-gray-900"
                                                : "text-gray-400"
                                        }
                                    />
                                    {label}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </nav>

            {/* User footer */}
            <div className="border-t border-gray-200 px-4 py-4">
                {demoMode ? (
                    <p className="text-xs text-gray-400">Demo preview</p>
                ) : (
                    <>
                        <div className="mb-3 flex flex-col">
                            <span className="truncate text-sm font-medium text-gray-900">
                                {user.name ?? user.email}
                            </span>
                            <span className="mt-0.5 text-xs capitalize text-gray-400">
                                {user.role}
                            </span>
                        </div>

                        <button
                            onClick={() => signOut({ callbackUrl: "/login" })}
                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-gray-500 transition-colors hover:bg-red-50 hover:text-red-600"
                        >
                            <LogOut size={15} />
                            Sign out
                        </button>
                    </>
                )}
            </div>
        </aside>
    );
}
