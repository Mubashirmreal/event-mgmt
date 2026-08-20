"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import type { inventory } from "@/lib/db/schema";
import { centsToInput, inputToCents } from "@/lib/utils";

type InventoryItem = typeof inventory.$inferSelect;

const CATEGORIES = [
    "Tables",
    "Chairs",
    "Lighting",
    "Audio/Visual",
    "Décor",
    "Catering",
    "Other",
];

const CONDITIONS = ["Excellent", "Good", "Fair", "Poor"];

interface InventoryModalProps {
    open: boolean;
    /** null = create mode */
    item: InventoryItem | null;
    onClose: () => void;
}

interface FormState {
    name: string;
    category: string;
    qty: string;
    unit: string;
    /** User enters rupees; stored/sent as cents */
    dailyRateRupees: string;
    condition: string;
    notes: string;
}

const EMPTY_FORM: FormState = {
    name: "",
    category: "",
    qty: "0",
    unit: "",
    dailyRateRupees: "",
    condition: "",
    notes: "",
};

export function InventoryModal({ open, item, onClose }: InventoryModalProps) {
    const router = useRouter();
    const isEdit = !!item;

    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (item) {
            setForm({
                name: item.name,
                category: item.category ?? "",
                qty: String(item.qty),
                unit: item.unit ?? "",
                dailyRateRupees: centsToInput(item.dailyRate),
                condition: item.condition ?? "",
                notes: item.notes ?? "",
            });
        } else {
            setForm(EMPTY_FORM);
        }
        setError(null);
    }, [item, open]);

    function field(key: keyof FormState) {
        return (
            e: React.ChangeEvent<
                HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
            >,
        ) => setForm((prev) => ({ ...prev, [key]: e.target.value }));
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);

        if (!form.name.trim()) {
            setError("Name is required.");
            return;
        }

        const parsedQty = parseInt(form.qty, 10);
        if (isNaN(parsedQty) || parsedQty < 0) {
            setError("Qty must be a non-negative whole number.");
            return;
        }

        // dailyRate: convert rupees → cents for the API
        const dailyRateCents = form.dailyRateRupees.trim()
            ? inputToCents(form.dailyRateRupees)
            : null;

        setLoading(true);
        try {
            const url = isEdit ? `/api/inventory/${item.id}` : "/api/inventory";
            const method = isEdit ? "PUT" : "POST";

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: form.name.trim(),
                    category: form.category.trim() || null,
                    qty: parsedQty,
                    unit: form.unit.trim() || null,
                    dailyRate: dailyRateCents,
                    condition: form.condition.trim() || null,
                    notes: form.notes.trim() || null,
                }),
            });

            if (!res.ok) {
                const data = await res.json();
                setError(data.error ?? "Something went wrong.");
                return;
            }

            router.refresh();
            onClose();
        } catch {
            setError("Network error. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    const inputClass =
        "mt-1 h-9 w-full rounded-lg border border-gray-200 px-3 text-sm text-gray-900 shadow-sm focus:border-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-300";
    const selectClass =
        "mt-1 h-9 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 shadow-sm focus:border-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-300";

    return (
        <Modal
            open={open}
            title={isEdit ? "Edit Item" : "New Inventory Item"}
            onClose={onClose}
            maxWidth="max-w-xl"
        >
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {/* Name */}
                <div>
                    <label className="block text-xs font-medium text-gray-700">
                        Name <span className="text-red-500">*</span>
                    </label>
                    <input
                        type="text"
                        value={form.name}
                        onChange={field("name")}
                        placeholder="e.g. Round Banquet Table"
                        className={inputClass}
                    />
                </div>

                {/* Category + Condition */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label className="block text-xs font-medium text-gray-700">
                            Category
                        </label>
                        <select
                            value={form.category}
                            onChange={field("category")}
                            className={selectClass}
                        >
                            <option value="">— Select —</option>
                            {CATEGORIES.map((c) => (
                                <option key={c} value={c}>
                                    {c}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-700">
                            Condition
                        </label>
                        <select
                            value={form.condition}
                            onChange={field("condition")}
                            className={selectClass}
                        >
                            <option value="">— Select —</option>
                            {CONDITIONS.map((c) => (
                                <option key={c} value={c}>
                                    {c}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Qty + Unit */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label className="block text-xs font-medium text-gray-700">
                            Qty <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="number"
                            min="0"
                            step="1"
                            value={form.qty}
                            onChange={field("qty")}
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-700">
                            Unit
                        </label>
                        <input
                            type="text"
                            value={form.unit}
                            onChange={field("unit")}
                            placeholder="e.g. pcs, sets"
                            className={inputClass}
                        />
                    </div>
                </div>

                {/* Daily Rate */}
                <div>
                    <label className="block text-xs font-medium text-gray-700">
                        Daily Rate (₹)
                    </label>
                    <div className="relative mt-1">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">
                            ₹
                        </span>
                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.dailyRateRupees}
                            onChange={field("dailyRateRupees")}
                            placeholder="0.00"
                            className="h-9 w-full rounded-lg border border-gray-200 pl-6 pr-3 text-sm text-gray-900 shadow-sm focus:border-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-300"
                        />
                    </div>
                    <p className="mt-0.5 text-xs text-gray-400">
                        Enter in rupees — stored as cents
                    </p>
                </div>

                {/* Notes */}
                <div>
                    <label className="block text-xs font-medium text-gray-700">
                        Notes
                    </label>
                    <textarea
                        value={form.notes}
                        onChange={field("notes")}
                        rows={2}
                        placeholder="Storage location, special instructions…"
                        className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-300"
                    />
                </div>

                {/* Error */}
                {error && (
                    <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                        {error}
                    </p>
                )}

                {/* Actions */}
                <div className="flex justify-end gap-3 pt-1">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading
                            ? "Saving…"
                            : isEdit
                                ? "Save changes"
                                : "Add item"}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
