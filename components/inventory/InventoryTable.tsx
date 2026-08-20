"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Package } from "lucide-react";
import { DataTable } from "@/components/ui/DataTable";
import { SearchInput } from "@/components/ui/SearchInput";
import { EmptyState } from "@/components/ui/EmptyState";
import { AvailabilityChecker } from "@/components/inventory/AvailabilityChecker";
import { formatCurrency } from "@/lib/utils";
import type { inventory } from "@/lib/db/schema";

type InventoryItem = typeof inventory.$inferSelect;

// Preset categories for the filter dropdown
const CATEGORIES = [
    "Tables",
    "Chairs",
    "Lighting",
    "Audio/Visual",
    "Décor",
    "Catering",
    "Other",
];

interface InventoryTableProps {
    items: InventoryItem[];
    onEdit: (item: InventoryItem) => void;
}

export function InventoryTable({ items, onEdit }: InventoryTableProps) {
    // Suppress unused router if not needed — keep for future delete
    const router = useRouter();
    void router; // referenced to satisfy lint; will be used when delete is added

    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("");
    const [checkerItem, setCheckerItem] = useState<InventoryItem | null>(null);

    const filtered = items.filter((item) => {
        const matchesSearch = search.trim()
            ? item.name.toLowerCase().includes(search.toLowerCase())
            : true;
        const matchesCategory = categoryFilter
            ? item.category === categoryFilter
            : true;
        return matchesSearch && matchesCategory;
    });

    function formatRate(cents: number | null) {
        if (cents == null) return "—";
        return `${formatCurrency(cents)}/day`;
    }

    return (
        <>
            {/* Filters row */}
            <div className="flex flex-wrap items-center gap-3">
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Search by item name…"
                    className="max-w-xs"
                />

                <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 shadow-sm focus:border-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-300"
                >
                    <option value="">All categories</option>
                    {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                            {c}
                        </option>
                    ))}
                </select>

                {(search.trim() || categoryFilter) && (
                    <p className="text-sm text-gray-400">
                        {filtered.length} result
                        {filtered.length !== 1 ? "s" : ""}
                    </p>
                )}
            </div>

            {/* Table */}
            <DataTable
                columns={[
                    { key: "name", header: "Name" },
                    {
                        key: "category",
                        header: "Category",
                        render: (row) => row.category ?? "—",
                    },
                    {
                        key: "qty",
                        header: "Qty",
                        render: (row) =>
                            `${row.qty}${row.unit ? ` ${row.unit}` : ""}`,
                    },
                    {
                        key: "dailyRate",
                        header: "Daily Rate",
                        render: (row) => formatRate(row.dailyRate),
                    },
                    {
                        key: "condition",
                        header: "Condition",
                        render: (row) => row.condition ?? "—",
                    },
                ]}
                rows={filtered}
                rowKey={(row) => row.id}
                emptyState={
                    search.trim() || categoryFilter ? (
                        <EmptyState
                            title="No items match your filters"
                            description="Try a different name or category."
                        />
                    ) : (
                        <EmptyState
                            Icon={Package}
                            title="No inventory items yet"
                            description="Add your first item using the button above."
                        />
                    )
                }
                renderActions={(row) => (
                    <div className="flex items-center justify-end gap-1">
                        <button
                            onClick={() => setCheckerItem(row)}
                            className="rounded-md px-2.5 py-1.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50"
                        >
                            Availability
                        </button>
                        <button
                            onClick={() => onEdit(row)}
                            className="rounded-md px-2.5 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100"
                        >
                            Edit
                        </button>
                    </div>
                )}
            />

            {/* Availability checker slide-in modal */}
            {checkerItem && (
                <AvailabilityChecker
                    item={checkerItem}
                    onClose={() => setCheckerItem(null)}
                />
            )}
        </>
    );
}
