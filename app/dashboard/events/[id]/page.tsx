import Link from "next/link";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { eq, asc } from "drizzle-orm";
import { AllocationPanel } from "@/components/events/AllocationPanel";
import { StatusPipeline } from "@/components/events/StatusPipeline";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatCurrency } from "@/lib/utils";
import { db } from "@/lib/db";
import { allocations, customers, events, inventory } from "@/lib/db/schema";

export const metadata = { title: "Event Detail — Event Mgmt" };

function NotFoundState() {
    return (
        <div className="space-y-6">
            <div className="flex items-center gap-3">
                <Link
                    href="/dashboard/events"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-400 transition-colors hover:bg-gray-50 hover:text-gray-600"
                    aria-label="Back to events"
                >
                    <ArrowLeft size={15} />
                </Link>
                <PageHeader title="Event not found" />
            </div>

            <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
                <p className="text-sm font-medium text-gray-700">
                    This event could not be found.
                </p>
                <p className="mt-1 text-sm text-gray-400">
                    It may have been deleted or the link is invalid.
                </p>
                <Link
                    href="/dashboard/events"
                    className="mt-5 inline-flex rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-700"
                >
                    Back to Events
                </Link>
            </div>
        </div>
    );
}

export default async function EventDetailPage({
    params,
}: {
    params: { id: string };
}) {
    const id = Number(params.id);

    if (!Number.isInteger(id) || id < 1) {
        return <NotFoundState />;
    }

    const [event] = await db
        .select({
            id: events.id,
            name: events.name,
            customerId: events.customerId,
            date: events.date,
            venue: events.venue,
            type: events.type,
            status: events.status,
            budget: events.budget,
            notes: events.notes,
            createdAt: events.createdAt,
            customerName: customers.name,
            customerCompany: customers.company,
            customerEmail: customers.email,
            customerPhone: customers.phone,
            customerType: customers.type,
        })
        .from(events)
        .innerJoin(customers, eq(events.customerId, customers.id))
        .where(eq(events.id, id))
        .limit(1);

    if (!event) {
        return <NotFoundState />;
    }

    const eventAllocations = await db
        .select({
            id: allocations.id,
            eventId: allocations.eventId,
            inventoryId: allocations.inventoryId,
            qtyAllocated: allocations.qtyAllocated,
            returned: allocations.returned,
            notes: allocations.notes,
            inventoryName: inventory.name,
            inventoryCategory: inventory.category,
            inventoryUnit: inventory.unit,
        })
        .from(allocations)
        .innerJoin(inventory, eq(allocations.inventoryId, inventory.id))
        .where(eq(allocations.eventId, id));

    const inventoryItems = await db
        .select({
            id: inventory.id,
            name: inventory.name,
            category: inventory.category,
            qty: inventory.qty,
            unit: inventory.unit,
        })
        .from(inventory)
        .orderBy(asc(inventory.name));

    const detailFields = [
        { label: "Date", value: event.date },
        { label: "Venue", value: event.venue ?? "—" },
        { label: "Type", value: event.type ?? "—" },
        { label: "Budget", value: formatCurrency(event.budget) },
        { label: "Customer", value: event.customerName },
        { label: "Company", value: event.customerCompany ?? "—" },
        { label: "Email", value: event.customerEmail },
        { label: "Phone", value: event.customerPhone ?? "—" },
    ];

    return (
        <div className="space-y-8">
            <div className="flex items-center gap-3">
                <Link
                    href="/dashboard/events"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-400 transition-colors hover:bg-gray-50 hover:text-gray-600"
                    aria-label="Back to events"
                >
                    <ArrowLeft size={15} />
                </Link>
                <PageHeader
                    title={event.name}
                    subtitle={event.customerCompany ?? event.customerName}
                    actions={<StatusBadge status={event.status} />}
                />
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-sm font-semibold text-gray-900">
                            Event Details
                        </h2>
                        <p className="mt-1 text-sm text-gray-500">
                            Key event and customer information for planning and fulfilment.
                        </p>
                    </div>
                    <div className="flex items-center gap-2 rounded-full bg-gray-50 px-3 py-1.5 text-sm text-gray-600">
                        <CalendarDays size={15} />
                        <span>{event.date}</span>
                    </div>
                </div>

                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {detailFields.map(({ label, value }) => (
                        <div key={label}>
                            <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                {label}
                            </dt>
                            <dd className="mt-1 text-sm text-gray-800">
                                {value}
                            </dd>
                        </div>
                    ))}

                    <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">
                            Customer Type
                        </dt>
                        <dd className="mt-1 text-sm text-gray-800">
                            {event.customerType ?? "—"}
                        </dd>
                    </div>

                    <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">
                            Created
                        </dt>
                        <dd className="mt-1 text-sm text-gray-800">
                            {new Date(event.createdAt).toLocaleDateString(
                                "en-GB",
                                {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                },
                            )}
                        </dd>
                    </div>

                    {event.notes && (
                        <div className="sm:col-span-2 xl:col-span-4">
                            <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                Notes
                            </dt>
                            <dd className="mt-1 whitespace-pre-wrap text-sm text-gray-800">
                                {event.notes}
                            </dd>
                        </div>
                    )}
                </dl>
            </div>

            <StatusPipeline eventId={event.id} currentStatus={event.status} />

            <AllocationPanel
                eventId={event.id}
                eventDate={event.date}
                allocations={eventAllocations}
                inventoryItems={inventoryItems}
            />
        </div>
    );
}
