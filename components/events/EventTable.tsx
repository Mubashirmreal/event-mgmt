"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { formatCurrency } from "@/lib/utils";

export interface EventTableRow {
    id: number;
    name: string;
    customerId: number;
    customerName: string;
    date: string;
    venue: string | null;
    type: string | null;
    status: string;
    budget: number | null;
    notes: string | null;
    createdAt: Date;
}

interface EventTableProps {
    initialEvents: EventTableRow[];
    onNew: () => void;
    onEdit: (event: EventTableRow) => void;
}

export function EventTable({ initialEvents, onNew, onEdit }: EventTableProps) {
    const router = useRouter();
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [deleteTarget, setDeleteTarget] = useState<EventTableRow | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);

    const filtered = initialEvents.filter((event) => {
        const query = search.trim().toLowerCase();
        const matchesSearch = query
            ? event.name.toLowerCase().includes(query) ||
              event.customerName.toLowerCase().includes(query) ||
              (event.venue ?? "").toLowerCase().includes(query)
            : true;

        const matchesStatus = statusFilter
            ? event.status === statusFilter
            : true;

        return matchesSearch && matchesStatus;
    });

    function openDelete(event: EventTableRow) {
        setDeleteError(null);
        setDeleteTarget(event);
    }

    function closeDelete() {
        setDeleteTarget(null);
        setDeleteError(null);
    }

    async function handleDelete() {
        if (!deleteTarget) return;
        setDeleting(true);
        setDeleteError(null);

        try {
            const res = await fetch(`/api/events/${deleteTarget.id}`, {
                method: "DELETE",
            });

            if (!res.ok) {
                const data = await res.json();
                setDeleteError(data.error ?? "Failed to delete.");
                return;
            }

            setDeleteTarget(null);
            router.refresh();
        } catch {
            setDeleteError("Network error. Please try again.");
        } finally {
            setDeleting(false);
        }
    }

    return (
        <div className="space-y-4">
            {/* Filters + New Event */}
            <div className="flex flex-wrap items-center gap-3">
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Search by event, customer, or venue…"
                    className="max-w-sm"
                />

                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 shadow-sm focus:border-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-300"
                >
                    <option value="">All statuses</option>
                    <option value="Enquiry">Enquiry</option>
                    <option value="Quoted">Quoted</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                </select>

                <button
                    onClick={onNew}
                    className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-700"
                >
                    + New Event
                </button>

                {(search.trim() || statusFilter) && (
                    <p className="text-sm text-gray-400">
                        {filtered.length} result
                        {filtered.length !== 1 ? "s" : ""}
                    </p>
                )}
            </div>

            {/* Table */}
            <DataTable
                columns={[
                    {
                        key: "name",
                        header: "Event",
                        render: (row) => (
                            <Link
                                href={`/dashboard/events/${row.id}`}
                                className="font-medium text-gray-900 hover:underline"
                            >
                                {row.name}
                            </Link>
                        ),
                    },
                    {
                        key: "customerName",
                        header: "Customer",
                        render: (row) => (
                            <Link
                                href={`/dashboard/customers/${row.customerId}`}
                                className="text-gray-700 hover:underline"
                            >
                                {row.customerName}
                            </Link>
                        ),
                    },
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
                        render: (row) => <StatusBadge status={row.status} />,
                    },
                    {
                        key: "budget",
                        header: "Budget",
                        render: (row) => formatCurrency(row.budget),
                    },
                ]}
                rows={filtered}
                rowKey={(row) => row.id}
                emptyState={
                    search.trim() || statusFilter ? (
                        <EmptyState
                            title="No events match your filters"
                            description="Try a different event name, customer, venue, or status."
                        />
                    ) : (
                        <EmptyState
                            Icon={CalendarDays}
                            title="No events yet"
                            description="Create your first event using the button above."
                        />
                    )
                }
                renderActions={(row) => (
                    <div className="flex items-center justify-end gap-1">
                        <button
                            onClick={() => onEdit(row)}
                            className="rounded-md px-2.5 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100"
                        >
                            Edit
                        </button>
                        <button
                            onClick={() => openDelete(row)}
                            className="rounded-md px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                        >
                            Delete
                        </button>
                    </div>
                )}
            />

            {/* Delete confirmation */}
            <ConfirmDialog
                open={!!deleteTarget}
                title="Delete event?"
                message={
                    deleteError ??
                    `Permanently delete "${deleteTarget?.name}"? This cannot be undone.`
                }
                onCancel={closeDelete}
                onConfirm={handleDelete}
                loading={deleting}
            />
        </div>
    );
}
