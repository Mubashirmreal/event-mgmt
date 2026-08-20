"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { formatCurrency } from "@/lib/utils";
import {
    LineItemRow,
    createEmptyLineItem,
    type LineItemData,
    type InventoryOption,
} from "@/components/quotations/LineItemRow";

interface QuoteBuilderProps {
    quoteId: number;
    /** Existing line items from server (for edit mode) */
    initialLineItems: {
        id: number;
        inventoryId: number | null;
        description: string | null;
        qty: number;
        unitPrice: number | null;
        total: number | null;
        inventoryName?: string;
        inventoryUnit?: string | null;
    }[];
}

export function QuoteBuilder({ quoteId, initialLineItems }: QuoteBuilderProps) {
    const router = useRouter();
    const [items, setItems] = useState<LineItemData[]>(() =>
        initialLineItems.map((item) => ({
            _cid: `existing-${item.id}`,
            id: item.id,
            inventoryId: item.inventoryId,
            description: item.description ?? "",
            qty: item.qty,
            unitPrice: item.unitPrice ?? 0,
            total: item.total ?? 0,
            inventoryName: item.inventoryName,
            inventoryUnit: item.inventoryUnit,
        })),
    );
    const [inventoryOptions, setInventoryOptions] = useState<InventoryOption[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    // Fetch inventory options
    useEffect(() => {
        let cancelled = false;
        fetch("/api/inventory")
            .then((res) => {
                if (!res.ok) throw new Error("Failed to load inventory");
                return res.json();
            })
            .then((data) => {
                if (!cancelled) {
                    setInventoryOptions(
                        data.map((inv: { id: number; name: string; dailyRate: number | null; unit: string | null }) => ({
                            id: inv.id,
                            name: inv.name,
                            dailyRate: inv.dailyRate,
                            unit: inv.unit,
                        })),
                    );
                }
            })
            .catch(() => {
                if (!cancelled) setInventoryOptions([]);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    function addItem() {
        setItems((prev) => [...prev, createEmptyLineItem()]);
    }

    function updateItem(updated: LineItemData) {
        setItems((prev) =>
            prev.map((item) => (item._cid === updated._cid ? updated : item)),
        );
    }

    function removeItem(cid: string) {
        setItems((prev) => prev.filter((item) => item._cid !== cid));
    }

    // Calculated totals
    const subtotalCents = items.reduce(
        (sum, item) => sum + (item.total || 0),
        0,
    );
    const taxCents = Math.round(subtotalCents * 0.1);
    const totalCents = subtotalCents + taxCents;

    async function handleSave() {
        setError(null);

        // Validate: at least one item with qty > 0
        const validItems = items.filter(
            (item) => item.qty > 0 && (item.description.trim() || item.inventoryId),
        );

        if (validItems.length === 0) {
            setError("At least one line item with a description is required.");
            return;
        }

        setSaving(true);
        try {
            const res = await fetch(`/api/quotations/${quoteId}/line-items`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    lineItems: validItems.map((item) => ({
                        inventoryId: item.inventoryId,
                        description: item.description.trim(),
                        qty: item.qty,
                        unitPrice: item.unitPrice,
                    })),
                }),
            });

            if (!res.ok) {
                const data = await res.json();
                setError(data.error ?? "Failed to save line items.");
                return;
            }

            router.refresh();
        } catch {
            setError("Network error. Please try again.");
        } finally {
            setSaving(false);
        }
    }

    const inputClass =
        "h-9 w-full rounded-lg border border-gray-200 px-3 text-sm text-gray-900 shadow-sm focus:border-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-300";

    return (
        <div className="space-y-4">
            {/* Header row */}
            <div className="grid grid-cols-12 gap-3 px-3 text-xs font-medium uppercase tracking-wide text-gray-500">
                <div className="col-span-3">Item</div>
                <div className="col-span-3">Description</div>
                <div className="col-span-2">Qty</div>
                <div className="col-span-2">Unit Price</div>
                <div className="col-span-1 text-right">Total</div>
                <div className="col-span-1" />
            </div>

            {/* Line items */}
            {items.map((item) => (
                <LineItemRow
                    key={item._cid}
                    item={item}
                    inventoryOptions={inventoryOptions}
                    onChange={updateItem}
                    onDelete={() => removeItem(item._cid)}
                    isNew={!item.id}
                />
            ))}

            {/* Add row button */}
            <button
                type="button"
                onClick={addItem}
                className="w-full rounded-lg border border-dashed border-gray-300 py-2.5 text-sm font-medium text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-700"
            >
                + Add line item
            </button>

            {/* Totals */}
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <div className="flex justify-between text-sm text-gray-600">
                    <span>Subtotal</span>
                    <span>{formatCurrency(subtotalCents)}</span>
                </div>
                <div className="mt-1 flex justify-between text-sm text-gray-600">
                    <span>Tax (10%)</span>
                    <span>{formatCurrency(taxCents)}</span>
                </div>
                <div className="mt-3 flex justify-between border-t border-gray-200 pt-3 text-base font-semibold text-gray-900">
                    <span>Total</span>
                    <span>{formatCurrency(totalCents)}</span>
                </div>
            </div>

            {/* Error */}
            {error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                    {error}
                </p>
            )}

            {/* Save */}
            <div className="flex justify-end">
                <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving || items.length === 0}
                    className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {saving ? "Saving…" : "Save Line Items"}
                </button>
            </div>
        </div>
    );
}
