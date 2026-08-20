"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FileText } from "lucide-react";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { formatQuoteCurrency } from "@/lib/quotations";

export interface QuoteTableRow {
    id: number;
    eventId: number;
    customerId: number;
    status: string;
    subtotal: number | null;
    tax: number | null;
    total: number | null;
    notes: string | null;
    createdAt: Date;
    eventName: string;
    customerName: string;
    customerCompany: string | null;
}

interface QuoteTableProps {
    initialQuotes: QuoteTableRow[];
    onNew: () => void;
}

export function QuoteTable({ initialQuotes, onNew }: QuoteTableProps) {
    const router = useRouter();
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [deleteTarget, setDeleteTarget] = useState<QuoteTableRow | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);

    const filtered = initialQuotes.filter((quote) => {
        const query = search.trim().toLowerCase();
        const matchesSearch = query
            ? quote.eventName.toLowerCase().includes(query) ||
              quote.customerName.toLowerCase().includes(query) ||
              (quote.customerCompany ?? "")
                  .toLowerCase()
                  .includes(query)
            : true;

        const matchesStatus = statusFilter ? quote.status === statusFilter : true;

        return matchesSearch && matchesStatus;
    });

    function openDelete(quote: QuoteTableRow) {
        setDeleteError(null);
        setDeleteTarget(quote);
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
            const res = await fetch(`/api/quotations/${deleteTarget.id}`, {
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

    function formatDate(date: Date) {
        return new Date(date).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    }

    return (
        <div className="space-y-4">
            {/* Filters + New Quote */}
            <div className="flex flex-wrap items-center gap-3">
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Search by event, customer, or company…"
                    className="max-w-sm"
                />

                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 shadow-sm focus:border-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-300"
                >
                    <option value="">All statuses</option>
                    <option value="Draft">Draft</option>
                    <option value="Sent">Sent</option>
                    <option value="Accepted">Accepted</option>
                    <option value="Rejected">Rejected</option>
                </select>

                <button
                    onClick={onNew}
                    className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-700"
                >
                    + New Quote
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
                        key: "id",
                        header: "Quote #",
                        render: (row) => (
                            <Link
                                href={`/dashboard/quotations/${row.id}`}
                                className="font-medium text-gray-900 hover:underline"
                            >
                                #{row.id}
                            </Link>
                        ),
                    },
                    {
                        key: "eventName",
                        header: "Event",
                        render: (row) => (
                            <Link
                                href={`/dashboard/events/${row.eventId}`}
                                className="text-gray-700 hover:underline"
                            >
                                {row.eventName}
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
                    {
                        key: "status",
                        header: "Status",
                        render: (row) => <StatusBadge status={row.status} />,
                    },
                    {
                        key: "total",
                        header: "Total",
                        render: (row) => formatQuoteCurrency(row.total),
                    },
                    {
                        key: "createdAt",
                        header: "Created",
                        render: (row) => formatDate(row.createdAt),
                    },
                ]}
                rows={filtered}
                rowKey={(row) => row.id}
                emptyState={
                    search.trim() || statusFilter ? (
                        <EmptyState
                            title="No quotations match your filters"
                            description="Try a different search term or status."
                        />
                    ) : (
                        <EmptyState
                            Icon={FileText}
                            title="No quotations yet"
                            description="Create your first quote using the button above."
                        />
                    )
                }
                renderActions={(row) => (
                    <div className="flex items-center justify-end gap-1">
                        <Link
                            href={`/dashboard/quotations/${row.id}`}
                            className="rounded-md px-2.5 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100"
                        >
                            View
                        </Link>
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
                title="Delete quotation?"
                message={
                    deleteError ??
                    `Permanently delete quotation #${deleteTarget?.id}? This cannot be undone.`
                }
                onCancel={closeDelete}
                onConfirm={handleDelete}
                loading={deleting}
            />
        </div>
    );
}
