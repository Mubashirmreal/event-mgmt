import { desc, eq, and, gt, or, sql } from "drizzle-orm";
import {
    Calendar,
    Package,
    DollarSign,
    Users,
    FileText,
    CheckCircle,
    TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatCurrency, formatCurrencyShort } from "@/lib/utils";
import { db } from "@/lib/db";
import { customers, events, inventory, quotations } from "@/lib/db/schema";

export const metadata = { title: "Dashboard — Event Mgmt" };

// ────────────────────────────────────────────────────────────
// Server Component
// ────────────────────────────────────────────────────────────

export default async function DashboardPage() {
    const today = new Date().toISOString().slice(0, 10);

    // Run all queries in parallel
    const [
        upcomingEventsResult,
        lowStockResult,
        confirmedRevenueResult,
        totalCustomersResult,
        openQuotesResult,
        completedEventsResult,
        recentEvents,
        recentQuotes,
    ] = await Promise.all([
        // 1. Upcoming Events: date > today AND status not Completed/Cancelled
        db
            .select({ count: sql<number>`count(*)` })
            .from(events)
            .where(
                and(
                    gt(events.date, today),
                    or(
                        eq(events.status, "Enquiry"),
                        eq(events.status, "Quoted"),
                        eq(events.status, "Confirmed"),
                        eq(events.status, "In Progress"),
                    ),
                ),
            ),

        // 2. Low Stock: inventory where qty < 3
        db
            .select({ count: sql<number>`count(*)` })
            .from(inventory)
            .where(sql`${inventory.qty} < 3`),

        // 3. Confirmed Revenue: sum(budget) where status IN (Confirmed, In Progress)
        db
            .select({ total: sql<number>`COALESCE(SUM(${events.budget}), 0)` })
            .from(events)
            .where(
                or(
                    eq(events.status, "Confirmed"),
                    eq(events.status, "In Progress"),
                ),
            ),

        // 4. Total Customers
        db
            .select({ count: sql<number>`count(*)` })
            .from(customers),

        // 5. Open Quotes: status IN (Draft, Sent)
        db
            .select({ count: sql<number>`count(*)` })
            .from(quotations)
            .where(
                or(
                    eq(quotations.status, "Draft"),
                    eq(quotations.status, "Sent"),
                ),
            ),

        // 6. Completed Events
        db
            .select({ count: sql<number>`count(*)` })
            .from(events)
            .where(eq(events.status, "Completed")),

        // 7. Recent Events (latest 5)
        db
            .select({
                id: events.id,
                name: events.name,
                status: events.status,
                date: events.date,
                customerName: customers.name,
            })
            .from(events)
            .innerJoin(customers, eq(events.customerId, customers.id))
            .orderBy(desc(events.createdAt))
            .limit(5),

        // 8. Recent Quotations (latest 5)
        db
            .select({
                id: quotations.id,
                status: quotations.status,
                total: quotations.total,
                eventName: events.name,
                createdAt: quotations.createdAt,
            })
            .from(quotations)
            .innerJoin(events, eq(quotations.eventId, events.id))
            .orderBy(desc(quotations.createdAt))
            .limit(5),
    ]);

    const upcomingEvents = Number(upcomingEventsResult[0]?.count ?? 0);
    const lowStockItems = Number(lowStockResult[0]?.count ?? 0);
    const confirmedRevenue = Number(confirmedRevenueResult[0]?.total ?? 0);
    const totalCustomers = Number(totalCustomersResult[0]?.count ?? 0);
    const openQuotes = Number(openQuotesResult[0]?.count ?? 0);
    const completedEvents = Number(completedEventsResult[0]?.count ?? 0);

    return (
        <div className="space-y-8">
            {/* ── Hero ── */}
            <div>
                <h1 className="text-2xl font-semibold text-gray-900">
                    Dashboard
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                    Overview of your event management pipeline.
                </p>
            </div>

            {/* ── KPI Cards ── */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <StatCard
                    label="Upcoming Events"
                    value={upcomingEvents}
                    Icon={Calendar}
                    hint={
                        upcomingEvents === 0
                            ? "No upcoming events"
                            : `Events after ${today}`
                    }
                />

                <StatCard
                    label="Low Stock Items"
                    value={lowStockItems}
                    Icon={Package}
                    hint={
                        lowStockItems > 0
                            ? "Inventory below 3 units"
                            : "All items adequately stocked"
                    }
                />

                <StatCard
                    label="Confirmed Revenue"
                    value={formatCurrencyShort(confirmedRevenue)}
                    Icon={DollarSign}
                    hint="From Confirmed + In Progress events"
                />

                <StatCard
                    label="Total Customers"
                    value={totalCustomers}
                    Icon={Users}
                    hint={
                        totalCustomers === 0
                            ? "No customers yet"
                            : "All-time customer count"
                    }
                />

                <StatCard
                    label="Open Quotes"
                    value={openQuotes}
                    Icon={FileText}
                    hint={
                        openQuotes > 0
                            ? "Draft or Sent quotations"
                            : "No open quotations"
                    }
                />

                <StatCard
                    label="Completed Events"
                    value={completedEvents}
                    Icon={CheckCircle}
                    hint={
                        completedEvents === 0
                            ? "No completed events yet"
                            : "All-time completions"
                    }
                />
            </div>

            {/* ── Quick Insight Banner ── */}
            {lowStockItems > 0 && (
                <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                    <Package
                        size={18}
                        className="mt-0.5 shrink-0 text-amber-600"
                    />
                    <div>
                        <p className="text-sm font-medium text-amber-800">
                            {lowStockItems} inventory item
                            {lowStockItems > 1 ? "s" : ""} below minimum stock
                        </p>
                        <Link
                            href="/dashboard/inventory"
                            className="mt-0.5 inline-block text-xs font-medium text-amber-700 underline underline-offset-2 hover:text-amber-900"
                        >
                            Review inventory →
                        </Link>
                    </div>
                </div>
            )}

            {openQuotes > 0 && (
                <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
                    <FileText
                        size={18}
                        className="mt-0.5 shrink-0 text-blue-600"
                    />
                    <div>
                        <p className="text-sm font-medium text-blue-800">
                            {openQuotes} quotation{openQuotes > 1 ? "s" : ""}{" "}
                            awaiting response
                        </p>
                        <Link
                            href="/dashboard/quotations"
                            className="mt-0.5 inline-block text-xs font-medium text-blue-700 underline underline-offset-2 hover:text-blue-900"
                        >
                            View quotations →
                        </Link>
                    </div>
                </div>
            )}

            {upcomingEvents > 0 && (
                <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3">
                    <TrendingUp
                        size={18}
                        className="mt-0.5 shrink-0 text-green-600"
                    />
                    <div>
                        <p className="text-sm font-medium text-green-800">
                            {formatCurrencyShort(confirmedRevenue)} pipeline revenue
                            from confirmed events
                        </p>
                        <Link
                            href="/dashboard/events"
                            className="mt-0.5 inline-block text-xs font-medium text-green-700 underline underline-offset-2 hover:text-green-900"
                        >
                            View events →
                        </Link>
                    </div>
                </div>
            )}

            {/* ── Recent Activity ── */}
            <div className="grid gap-6 lg:grid-cols-2">
                {/* Recent Events */}
                <div className="rounded-xl border border-gray-200 bg-white p-6">
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h2 className="text-sm font-semibold text-gray-900">
                                Recent Events
                            </h2>
                            <p className="mt-0.5 text-xs text-gray-400">
                                Latest {recentEvents.length} event
                                {recentEvents.length !== 1 ? "s" : ""}
                            </p>
                        </div>
                        <Link
                            href="/dashboard/events"
                            className="text-xs font-medium text-gray-500 underline underline-offset-2 hover:text-gray-700"
                        >
                            View all
                        </Link>
                    </div>

                    {recentEvents.length === 0 ? (
                        <p className="py-6 text-center text-sm text-gray-400">
                            No events yet.
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {recentEvents.map((ev) => (
                                <Link
                                    key={ev.id}
                                    href={`/dashboard/events/${ev.id}`}
                                    className="flex items-center justify-between rounded-lg border border-gray-100 px-3 py-3 transition-colors hover:bg-gray-50"
                                >
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">
                                            {ev.name}
                                        </p>
                                        <p className="mt-0.5 text-xs text-gray-500">
                                            {ev.customerName} · {ev.date}
                                        </p>
                                    </div>
                                    <StatusBadge status={ev.status} />
                                </Link>
                            ))}
                        </div>
                    )}
                </div>

                {/* Recent Quotations */}
                <div className="rounded-xl border border-gray-200 bg-white p-6">
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h2 className="text-sm font-semibold text-gray-900">
                                Recent Quotations
                            </h2>
                            <p className="mt-0.5 text-xs text-gray-400">
                                Latest {recentQuotes.length} quotation
                                {recentQuotes.length !== 1 ? "s" : ""}
                            </p>
                        </div>
                        <Link
                            href="/dashboard/quotations"
                            className="text-xs font-medium text-gray-500 underline underline-offset-2 hover:text-gray-700"
                        >
                            View all
                        </Link>
                    </div>

                    {recentQuotes.length === 0 ? (
                        <p className="py-6 text-center text-sm text-gray-400">
                            No quotations yet.
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {recentQuotes.map((q) => (
                                <Link
                                    key={q.id}
                                    href={`/dashboard/quotations/${q.id}`}
                                    className="flex items-center justify-between rounded-lg border border-gray-100 px-3 py-3 transition-colors hover:bg-gray-50"
                                >
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">
                                            #{q.id} — {q.eventName}
                                        </p>
                                        <p className="mt-0.5 text-xs text-gray-500">
                                            {formatCurrency(q.total)} ·{" "}
                                            {new Date(
                                                q.createdAt,
                                            ).toLocaleDateString("en-GB", {
                                                day: "numeric",
                                                month: "short",
                                                year: "numeric",
                                            })}
                                        </p>
                                    </div>
                                    <StatusBadge status={q.status} />
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
