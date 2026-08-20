"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Users } from "lucide-react";
import { DataTable } from "@/components/ui/DataTable";
import { SearchInput } from "@/components/ui/SearchInput";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { customers } from "@/lib/db/schema";

type Customer = typeof customers.$inferSelect;

interface CustomerTableProps {
    customers: Customer[];
    onEdit: (customer: Customer) => void;
}

export function CustomerTable({
    customers: rows,
    onEdit,
}: CustomerTableProps) {
    const router = useRouter();
    const [search, setSearch] = useState("");
    const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);

    // Client-side filter on the server-fetched snapshot
    const filtered = search.trim()
        ? rows.filter(
            (c) =>
                c.name.toLowerCase().includes(search.toLowerCase()) ||
                c.email.toLowerCase().includes(search.toLowerCase()) ||
                (c.company ?? "")
                    .toLowerCase()
                    .includes(search.toLowerCase()),
        )
        : rows;

    function openDelete(customer: Customer) {
        setDeleteError(null);
        setDeleteTarget(customer);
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
            const res = await fetch(`/api/customers/${deleteTarget.id}`, {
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
        <>
            {/* Search bar */}
            <div className="flex items-center gap-3">
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Search by name, email or company…"
                    className="max-w-sm"
                />
                {search.trim() && (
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
                        header: "Name",
                        render: (row) => (
                            <Link
                                href={`/dashboard/customers/${row.id}`}
                                className="font-medium text-gray-900 hover:underline"
                            >
                                {row.name}
                            </Link>
                        ),
                    },
                    { key: "email", header: "Email" },
                    {
                        key: "company",
                        header: "Company",
                        render: (row) => row.company ?? "—",
                    },
                    {
                        key: "phone",
                        header: "Phone",
                        render: (row) => row.phone ?? "—",
                    },
                    {
                        key: "type",
                        header: "Type",
                        render: (row) => row.type ?? "—",
                    },
                ]}
                rows={filtered}
                rowKey={(row) => row.id}
                emptyState={
                    search.trim() ? (
                        <EmptyState
                            title="No customers match your search"
                            description="Try a different name, email, or company."
                        />
                    ) : (
                        <EmptyState
                            Icon={Users}
                            title="No customers yet"
                            description="Create your first customer using the button above."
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
                title="Delete customer?"
                message={
                    deleteError ??
                    `Permanently delete "${deleteTarget?.name}"? This cannot be undone.`
                }
                onCancel={closeDelete}
                onConfirm={handleDelete}
                loading={deleting}
            />
        </>
    );
}
