"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Package, Pencil, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { cn } from "@/lib/utils";

export interface EventAllocation {
    id: number;
    eventId: number;
    inventoryId: number;
    qtyAllocated: number;
    returned: number;
    notes: string | null;
    inventoryName: string;
    inventoryCategory: string | null;
    inventoryUnit: string | null;
}

export interface AllocationInventoryItem {
    id: number;
    name: string;
    category: string | null;
    qty: number;
    unit: string | null;
}

interface AllocationPanelProps {
    eventId: number;
    eventDate: string;
    allocations: EventAllocation[];
    inventoryItems: AllocationInventoryItem[];
}

interface AvailabilityResult {
    total: number;
    allocated: number;
    available: number;
}

export function AllocationPanel({
    eventId,
    eventDate,
    allocations: initialAllocations,
    inventoryItems,
}: AllocationPanelProps) {
    const router = useRouter();

    // -- Create allocation --
    const [createInvId, setCreateInvId] = useState("");
    const [createQty, setCreateQty] = useState("");
    const [createNotes, setCreateNotes] = useState("");
    const [createLoading, setCreateLoading] = useState(false);
    const [createError, setCreateError] = useState<string | null>(null);
    const [availability, setAvailability] = useState<AvailabilityResult | null>(
        null,
    );
    const [checkingAvailability, setCheckingAvailability] = useState(false);

    // -- Edit allocation (inline) --
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editReturned, setEditReturned] = useState("");
    const [editNotes, setEditNotes] = useState("");
    const [editLoading, setEditLoading] = useState(false);
    const [editError, setEditError] = useState<string | null>(null);

    // -- Delete allocation --
    const [deleteTarget, setDeleteTarget] = useState<EventAllocation | null>(
        null,
    );
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);

    // Check availability when inventory selection changes
    async function checkAvailability(inventoryId: number) {
        setCheckingAvailability(true);
        setAvailability(null);
        try {
            const res = await fetch(
                `/api/inventory/${inventoryId}/availability?date=${encodeURIComponent(eventDate)}`,
            );
            if (!res.ok) {
                setAvailability(null);
                return;
            }
            const data = await res.json();
            setAvailability(data);
        } catch {
            setAvailability(null);
        } finally {
            setCheckingAvailability(false);
        }
    }

    async function handleCreate(e: React.FormEvent) {
        e.preventDefault();
        setCreateError(null);

        if (!createInvId) {
            setCreateError("Please select an inventory item.");
            return;
        }
        const qty = parseInt(createQty, 10);
        if (isNaN(qty) || qty < 1) {
            setCreateError("Quantity must be at least 1.");
            return;
        }

        setCreateLoading(true);
        try {
            const res = await fetch("/api/allocations", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    eventId,
                    inventoryId: Number(createInvId),
                    qtyAllocated: qty,
                    notes: createNotes.trim() || null,
                }),
            });

            if (!res.ok) {
                const data = await res.json();
                setCreateError(data.error ?? "Failed to create allocation.");
                return;
            }

            setCreateInvId("");
            setCreateQty("");
            setCreateNotes("");
            setAvailability(null);
            router.refresh();
        } catch {
            setCreateError("Network error. Please try again.");
        } finally {
            setCreateLoading(false);
        }
    }

    function openEdit(alloc: EventAllocation) {
        setEditingId(alloc.id);
        setEditReturned(String(alloc.returned));
        setEditNotes(alloc.notes ?? "");
        setEditError(null);
    }

    function cancelEdit() {
        setEditingId(null);
        setEditReturned("");
        setEditNotes("");
        setEditError(null);
    }

    async function handleSaveEdit() {
        if (!editingId) return;
        setEditLoading(true);
        setEditError(null);

        const returned = parseInt(editReturned, 10);
        if (isNaN(returned) || returned < 0) {
            setEditError("Returned must be a non-negative integer.");
            setEditLoading(false);
            return;
        }

        // Find original allocation to validate max
        const original = initialAllocations.find((a) => a.id === editingId);
        if (original && returned > original.qtyAllocated) {
            setEditError(
                `Returned cannot exceed the allocated quantity (${original.qtyAllocated}).`,
            );
            setEditLoading(false);
            return;
        }

        try {
            const res = await fetch(`/api/allocations/${editingId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    returned,
                    notes: editNotes.trim() || null,
                }),
            });

            if (!res.ok) {
                const data = await res.json();
                setEditError(data.error ?? "Failed to update allocation.");
                return;
            }

            cancelEdit();
            router.refresh();
        } catch {
            setEditError("Network error. Please try again.");
        } finally {
            setEditLoading(false);
        }
    }

    function openDelete(alloc: EventAllocation) {
        setDeleteError(null);
        setDeleteTarget(alloc);
    }

    function closeDelete() {
        setDeleteTarget(null);
        setDeleteError(null);
    }

    async function handleDelete() {
        if (!deleteTarget) return;
        setDeleteLoading(true);
        setDeleteError(null);

        try {
            const res = await fetch(`/api/allocations/${deleteTarget.id}`, {
                method: "DELETE",
            });

            if (!res.ok) {
                const data = await res.json();
                setDeleteError(data.error ?? "Failed to delete allocation.");
                return;
            }

            setDeleteTarget(null);
            router.refresh();
        } catch {
            setDeleteError("Network error. Please try again.");
        } finally {
            setDeleteLoading(false);
        }
    }

    const inputClass =
        "mt-1 h-9 w-full rounded-lg border border-gray-200 px-3 text-sm text-gray-900 shadow-sm focus:border-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-300";
    const selectClass =
        "mt-1 h-9 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 shadow-sm focus:border-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-300";

    return (
        <div className="grid gap-6 xl:grid-cols-[1.3fr_0.9fr]">
            {/* ── Allocations list + create form ── */}
            <div className="space-y-4">
                <div className="rounded-xl border border-gray-200 bg-white p-6">
                    <div className="mb-4 flex items-center justify-between gap-4">
                        <div>
                            <h2 className="text-sm font-semibold text-gray-900">
                                Allocations
                            </h2>
                            <p className="mt-1 text-sm text-gray-500">
                                Inventory currently assigned to this event.
                            </p>
                        </div>
                    </div>

                    {initialAllocations.length === 0 ? (
                        <EmptyState
                            Icon={Package}
                            title="No allocations yet"
                            description="Use the form below to assign inventory."
                        />
                    ) : (
                        <div className="space-y-3">
                            {initialAllocations.map((alloc) => {
                                const isEditing = editingId === alloc.id;
                                const returnedCount =
                                    isEditing
                                        ? parseInt(editReturned, 10) || 0
                                        : alloc.returned;
                                const active =
                                    alloc.qtyAllocated - returnedCount;

                                return (
                                    <div
                                        key={alloc.id}
                                        className="rounded-lg border border-gray-200 px-4 py-4"
                                    >
                                        {isEditing ? (
                                            /* ── Inline edit mode ── */
                                            <div className="space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900">
                                                            {
                                                                alloc.inventoryName
                                                            }
                                                        </p>
                                                        <p className="text-xs text-gray-500">
                                                            {alloc.inventoryCategory ??
                                                                "Uncategorized"}{" "}
                                                            · Allocated:{" "}
                                                            {
                                                                alloc.qtyAllocated
                                                            }
                                                            {alloc.inventoryUnit
                                                                ? ` ${alloc.inventoryUnit}`
                                                                : ""}
                                                        </p>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={cancelEdit}
                                                        className="rounded-md px-2 py-1 text-xs text-gray-500 hover:bg-gray-100"
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>

                                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                                    <div>
                                                        <label className="block text-xs font-medium text-gray-700">
                                                            Returned
                                                        </label>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            step="1"
                                                            max={
                                                                alloc.qtyAllocated
                                                            }
                                                            value={
                                                                editReturned
                                                            }
                                                            onChange={(e) =>
                                                                setEditReturned(
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            className={inputClass}
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-medium text-gray-700">
                                                            Notes
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={editNotes}
                                                            onChange={(e) =>
                                                                setEditNotes(
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            placeholder="Optional notes…"
                                                            className={inputClass}
                                                        />
                                                    </div>
                                                </div>

                                                {editError && (
                                                    <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                                                        {editError}
                                                    </p>
                                                )}

                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={handleSaveEdit}
                                                        disabled={editLoading}
                                                        className="rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-gray-700 disabled:opacity-60"
                                                    >
                                                        {editLoading
                                                            ? "Saving…"
                                                            : "Save"}
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            /* ── Display mode ── */
                                            <>
                                                <div className="flex flex-wrap items-start justify-between gap-3">
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900">
                                                            {
                                                                alloc.inventoryName
                                                            }
                                                        </p>
                                                        <p className="mt-1 text-xs text-gray-500">
                                                            {alloc.inventoryCategory ??
                                                                "Uncategorized"}
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <button
                                                            onClick={() =>
                                                                openEdit(alloc)
                                                            }
                                                            className="rounded-md p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
                                                            aria-label="Edit allocation"
                                                        >
                                                            <Pencil size={14} />
                                                        </button>
                                                        <button
                                                            onClick={() =>
                                                                openDelete(
                                                                    alloc,
                                                                )
                                                            }
                                                            className="rounded-md p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
                                                            aria-label="Delete allocation"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>
                                                </div>
                                                <div className="mt-2 flex gap-4 text-sm text-gray-600">
                                                    <p>
                                                        Allocated:{" "}
                                                        {alloc.qtyAllocated}
                                                        {alloc.inventoryUnit
                                                            ? ` ${alloc.inventoryUnit}`
                                                            : ""}
                                                    </p>
                                                    <p>
                                                        Returned:{" "}
                                                        {alloc.returned}
                                                        {alloc.inventoryUnit
                                                            ? ` ${alloc.inventoryUnit}`
                                                            : ""}
                                                    </p>
                                                    <p
                                                        className={cn(
                                                            active > 0
                                                                ? "text-amber-600"
                                                                : "text-green-600",
                                                        )}
                                                    >
                                                        Active: {active}
                                                        {alloc.inventoryUnit
                                                            ? ` ${alloc.inventoryUnit}`
                                                            : ""}
                                                    </p>
                                                </div>
                                                {alloc.notes && (
                                                    <p className="mt-2 text-sm text-gray-600">
                                                        {alloc.notes}
                                                    </p>
                                                )}
                                            </>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* ── Create allocation form ── */}
                <div className="rounded-xl border border-gray-200 bg-white p-6">
                    <h2 className="text-sm font-semibold text-gray-900">
                        Add Allocation
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Assign inventory items to this event.
                    </p>

                    <form
                        onSubmit={handleCreate}
                        className="mt-4 space-y-4"
                        noValidate
                    >
                        {/* Inventory select + qty */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="block text-xs font-medium text-gray-700">
                                    Inventory Item
                                </label>
                                <select
                                    value={createInvId}
                                    onChange={(e) => {
                                        setCreateInvId(e.target.value);
                                        setCreateError(null);
                                        const id = Number(e.target.value);
                                        if (id > 0) checkAvailability(id);
                                        else setAvailability(null);
                                    }}
                                    className={selectClass}
                                >
                                    <option value="">
                                        — Select inventory —
                                    </option>
                                    {inventoryItems.map((item) => (
                                        <option key={item.id} value={item.id}>
                                            {item.name} (Stock: {item.qty}
                                            {item.unit ? ` ${item.unit}` : ""})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-700">
                                    Quantity
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={createQty}
                                    onChange={(e) => {
                                        setCreateQty(e.target.value);
                                        setCreateError(null);
                                    }}
                                    placeholder="e.g. 10"
                                    className={inputClass}
                                />
                            </div>
                        </div>

                        {/* Availability info */}
                        {checkingAvailability && (
                            <p className="text-xs text-gray-400">
                                Checking availability…
                            </p>
                        )}
                        {availability && (
                            <div
                                className={cn(
                                    "rounded-lg px-3 py-2 text-sm",
                                    availability.available > 0
                                        ? "bg-green-50 text-green-700"
                                        : "bg-red-50 text-red-700",
                                )}
                            >
                                Available on {eventDate}: {availability.available}{" "}
                                / {availability.total} total (
                                {availability.allocated} already allocated)
                            </div>
                        )}

                        {/* Notes */}
                        <div>
                            <label className="block text-xs font-medium text-gray-700">
                                Notes
                            </label>
                            <input
                                type="text"
                                value={createNotes}
                                onChange={(e) => setCreateNotes(e.target.value)}
                                placeholder="Optional notes…"
                                className={inputClass}
                            />
                        </div>

                        {/* Error */}
                        {createError && (
                            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                                {createError}
                            </p>
                        )}

                        {/* Submit */}
                        <div className="flex justify-end">
                            <button
                                type="submit"
                                disabled={createLoading}
                                className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {createLoading
                                    ? "Allocating…"
                                    : "Allocate Inventory"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* ── Inventory Pool ── */}
            <div className="rounded-xl border border-gray-200 bg-white p-6">
                <h2 className="text-sm font-semibold text-gray-900">
                    Inventory Pool
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                    All inventory available for allocation.
                </p>

                <div className="mt-4 space-y-3">
                    {inventoryItems.length > 0 ? (
                        inventoryItems.map((item) => (
                            <div
                                key={item.id}
                                className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 px-3 py-3"
                            >
                                <div>
                                    <p className="text-sm font-medium text-gray-900">
                                        {item.name}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                        {item.category ?? "Uncategorized"}
                                    </p>
                                </div>
                                <p className="text-sm text-gray-600">
                                    {item.qty}
                                    {item.unit ? ` ${item.unit}` : ""}
                                </p>
                            </div>
                        ))
                    ) : (
                        <EmptyState
                            title="No inventory available"
                            description="Inventory items will appear here once added."
                        />
                    )}
                </div>
            </div>

            {/* ── Delete confirmation ── */}
            <ConfirmDialog
                open={!!deleteTarget}
                title="Delete allocation?"
                message={
                    deleteError ??
                    `Remove "${deleteTarget?.inventoryName}" from this event?`
                }
                onCancel={closeDelete}
                onConfirm={handleDelete}
                loading={deleteLoading}
            />
        </div>
    );
}
