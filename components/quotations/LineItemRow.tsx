"use client";

import { useEffect, useState } from "react";
import { formatCurrency } from "@/lib/utils";

export interface InventoryOption {
    id: number;
    name: string;
    dailyRate: number | null;
    unit: string | null;
}

export interface LineItemData {
    /** Temporary client-side ID for tracking rows before save */
    _cid: string;
    id?: number;
    inventoryId: number | null;
    description: string;
    qty: number;
    unitPrice: number;
    total: number;
    inventoryName?: string;
    inventoryUnit?: string | null;
}

interface LineItemRowProps {
    item: LineItemData;
    inventoryOptions: InventoryOption[];
    onChange: (item: LineItemData) => void;
    onDelete: () => void;
    isNew?: boolean;
}

let cidCounter = 0;
function genCid() {
    return `line-${Date.now()}-${cidCounter++}`;
}

export function createEmptyLineItem(): LineItemData {
    return {
        _cid: genCid(),
        inventoryId: null,
        description: "",
        qty: 1,
        unitPrice: 0,
        total: 0,
    };
}

export function LineItemRow({
    item,
    inventoryOptions,
    onChange,
    onDelete,
    isNew,
}: LineItemRowProps) {
    const [description, setDescription] = useState(item.description);
    const [qty, setQty] = useState(String(item.qty));
    const [unitPrice, setUnitPrice] = useState(
        item.unitPrice ? (item.unitPrice / 100).toFixed(2) : "",
    );
    const [selectedInvId, setSelectedInvId] = useState(
        item.inventoryId ? String(item.inventoryId) : "",
    );

    // Recalculate total whenever qty or unitPrice changes
    useEffect(() => {
        const q = parseInt(qty, 10);
        const price = Math.round(parseFloat(unitPrice) * 100);
        const total = Number.isInteger(q) && q > 0 && !isNaN(price)
            ? Math.round(q * price)
            : 0;

        if (total !== item.total) {
            onChange({
                ...item,
                qty: Number.isInteger(q) && q > 0 ? q : 0,
                unitPrice: isNaN(price) ? 0 : price,
                total,
                description,
                inventoryId: selectedInvId ? Number(selectedInvId) : null,
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [qty, unitPrice, description, selectedInvId]);

    // When inventory is selected, auto-fill description + unitPrice
    function handleInventoryChange(invId: string) {
        setSelectedInvId(invId);

        if (!invId) {
            // Free-form: clear auto-filled values
            setDescription("");
            setUnitPrice("");
            onChange({
                ...item,
                inventoryId: null,
                description: "",
                unitPrice: 0,
                total: 0,
            });
            return;
        }

        const inv = inventoryOptions.find(
            (i) => i.id === Number(invId),
        );
        if (inv) {
            setDescription(inv.name);
            setUnitPrice(
                inv.dailyRate != null ? (inv.dailyRate / 100).toFixed(2) : "",
            );
            onChange({
                ...item,
                inventoryId: inv.id,
                description: inv.name,
                unitPrice: inv.dailyRate ?? 0,
                total:
                    parseInt(qty, 10) > 0 && inv.dailyRate != null
                        ? Math.round(parseInt(qty, 10) * inv.dailyRate)
                        : 0,
                inventoryName: inv.name,
                inventoryUnit: inv.unit,
            });
        }
    }

    const inputClass =
        "h-9 w-full rounded-lg border border-gray-200 px-3 text-sm text-gray-900 shadow-sm focus:border-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-300";

    const rowTotal = item.total;

    return (
        <div
            className={[
                "grid grid-cols-12 items-center gap-3 rounded-lg border px-3 py-3",
                isNew ? "border-gray-300 bg-blue-50/50" : "border-gray-200 bg-white",
            ].join(" ")}
        >
            {/* Inventory select */}
            <div className="col-span-3">
                <select
                    value={selectedInvId}
                    onChange={(e) => handleInventoryChange(e.target.value)}
                    className={inputClass}
                >
                    <option value="">— Free-form —</option>
                    {inventoryOptions.map((inv) => (
                        <option key={inv.id} value={inv.id}>
                            {inv.name}
                        </option>
                    ))}
                </select>
            </div>

            {/* Description */}
            <div className="col-span-3">
                <input
                    type="text"
                    value={description}
                    onChange={(e) => {
                        setDescription(e.target.value);
                        onChange({
                            ...item,
                            description: e.target.value,
                        });
                    }}
                    placeholder="Description"
                    className={inputClass}
                />
            </div>

            {/* Qty */}
            <div className="col-span-2">
                <input
                    type="number"
                    min="1"
                    step="1"
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    placeholder="Qty"
                    className={inputClass}
                />
            </div>

            {/* Unit Price (₹) */}
            <div className="col-span-2">
                <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">
                        ₹
                    </span>
                    <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={unitPrice}
                        onChange={(e) => setUnitPrice(e.target.value)}
                        placeholder="0.00"
                        className="h-9 w-full rounded-lg border border-gray-200 pl-6 pr-3 text-sm text-gray-900 shadow-sm focus:border-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-300"
                    />
                </div>
            </div>

            {/* Total */}
            <div className="col-span-1 text-right text-sm font-medium text-gray-800">
                {rowTotal > 0 ? formatCurrency(rowTotal) : "—"}
            </div>

            {/* Delete */}
            <div className="col-span-1 flex justify-end">
                <button
                    type="button"
                    onClick={onDelete}
                    className="rounded-md p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
                    aria-label="Remove line item"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                </button>
            </div>
        </div>
    );
}
