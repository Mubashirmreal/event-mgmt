import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { db } from "@/lib/db";
import { customers, events } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const metadata = { title: "Customer Detail — Event Mgmt" };

export default async function CustomerDetailPage({
    params,
}: {
    params: { id: string };
}) {
    const id = Number(params.id);
    if (!Number.isInteger(id) || id < 1) notFound();

    const [customer] = await db
        .select()
        .from(customers)
        .where(eq(customers.id, id))
        .limit(1);

    if (!customer) notFound();

    const linkedEvents = await db
        .select()
        .from(events)
        .where(eq(events.customerId, id));

    const DETAIL_FIELDS = [
        { label: "Email", value: customer.email },
        { label: "Company", value: customer.company ?? "—" },
        { label: "Phone", value: customer.phone ?? "—" },
        { label: "Type", value: customer.type ?? "—" },
        {
            label: "Added",
            value: new Date(customer.createdAt).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
            }),
        },
    ];

    return (
        <div className="space-y-8">
            {/* Back + header */}
            <div className="flex items-center gap-3">
                <Link
                    href="/dashboard/customers"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-400 transition-colors hover:bg-gray-50 hover:text-gray-600"
                    aria-label="Back to customers"
                >
                    <ArrowLeft size={15} />
                </Link>
                <PageHeader
                    title={customer.name}
                    subtitle={customer.company ?? customer.email}
                />
            </div>

            {/* Detail card */}
            <div className="rounded-xl border border-gray-200 bg-white p-6">
                <h2 className="mb-4 text-sm font-semibold text-gray-900">
                    Contact Details
                </h2>
                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {DETAIL_FIELDS.map(({ label, value }) => (
                        <div key={label}>
                            <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                {label}
                            </dt>
                            <dd className="mt-0.5 text-sm text-gray-800">
                                {value}
                            </dd>
                        </div>
                    ))}
                    {customer.notes && (
                        <div className="col-span-full">
                            <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                Notes
                            </dt>
                            <dd className="mt-0.5 whitespace-pre-wrap text-sm text-gray-800">
                                {customer.notes}
                            </dd>
                        </div>
                    )}
                </dl>
            </div>

            {/* Event history */}
            <div className="space-y-3">
                <h2 className="text-sm font-semibold text-gray-900">
                    Event History{" "}
                    <span className="ml-1 text-gray-400">
                        ({linkedEvents.length})
                    </span>
                </h2>

                <DataTable
                    columns={[
                        { key: "name", header: "Event Name" },
                        { key: "date", header: "Date" },
                        {
                            key: "venue",
                            header: "Venue",
                            render: (row) => row.venue ?? "—",
                        },
                        {
                            key: "type",
                            header: "Type",
                            render: (row) => row.type ?? "—",
                        },
                        {
                            key: "status",
                            header: "Status",
                            render: (row) => (
                                <StatusBadge status={row.status} />
                            ),
                        },
                        {
                            key: "budget",
                            header: "Budget",
                            render: (row) =>
                                row.budget != null
                                    ? `$${(row.budget / 100).toLocaleString()}`
                                    : "—",
                        },
                    ]}
                    rows={linkedEvents}
                    rowKey={(row) => row.id}
                    emptyState={
                        <EmptyState
                            Icon={CalendarDays}
                            title="No events yet"
                            description="Events linked to this customer will appear here."
                        />
                    }
                />
            </div>
        </div>
    );
}
