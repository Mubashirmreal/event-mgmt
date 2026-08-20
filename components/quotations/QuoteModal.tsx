"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { formatCurrency } from "@/lib/utils";
import {
    LineItemRow,
    createEmptyLineItem,
    type LineItemData,
    type InventoryOption,
} from "@/components/quotations/LineItemRow";

interface CustomerOption {
    id: number;
    name: string;
    company: string | null;
}

interface EventOption {
    id: number;
    name: string;
    date: string;
    customerId: number;
}

interface QuoteModalProps {
    open: boolean;
    onClose: () => void;
}

export function QuoteModal({ open, onClose }: QuoteModalProps) {
    const router = useRouter();

    const [customers, setCustomers] = useState<CustomerOption[]>([]);
    const [events, setEvents] = useState<EventOption[]>([]);
    const [inventoryOptions, setInventoryOptions] = useState<InventoryOption[]>([]);
    const [loadingData, setLoadingData] = useState(false);

    const [selectedEventId, setSelectedEventId] = useState("");
    const [selectedCustomerId, setSelectedCustomerId] = useState("");
    const [notes, setNotes] = useState("");
    const [lineItems, setLineItems] = useState<LineItemData[]>([]);

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Fetch reference data when modal opens
    useEffect(() => {
        if (!open) return;
        setLoadingData(true);
        setError(null);
        setLineItems([]);
        setSelectedEventId("");
        setSelectedCustomerId("");
        setNotes("");

        Promise.all([
            fetch("/api/customers").then((r) => r.ok ? r.json() : []),
            fetch("/api/events").then((r) => r.ok ? r.json() : []),
            fetch("/api/inventory").then((r) => r.ok ? r.json() : []),
        ])
            .then(([custData, eventData, invData]) => {
                setCustomers(custData);
                setEvents(eventData);
                setInventoryOptions(
                    invData.map((inv: { id: number; name: string; dailyRate: number | null; unit: string | null }) => ({
                        id: inv.id,
                        name: inv.name,
                        dailyRate: inv.dailyRate,
                        unit: inv.unit,
                    })),
                );
            })
            .catch(() => {
                setCustomers([]);
                setEvents([]);
                setInventoryOptions([]);
            })
            .finally(() => setLoadingData(false));
    }, [open]);

    function addItem() {
        setLineItems((prev) => [...prev, createEmptyLineItem()]);
    }

    function updateItem(updated: LineItemData) {
        setLineItems((prev) =>
            prev.map((item) => (item._cid === updated._cid ? updated : item)),
        );
    }

    function removeItem(cid: string) {
        setLineItems((prev) => prev.filter((item) => item._cid !== cid));
    }

    // Auto-filter events by selected customer
    const filteredEvents = selectedCustomerId
        ? events.filter(
              (e) => e.customerId === Number(selectedCustomerId),
          )
        : events;

    // Calculated totals
    const subtotalCents = lineItems.reduce(
        (sum, item) => sum + (item.total || 0),
        0,
    );
    const taxCents = Math.round(subtotalCents * 0.1);
    const totalCents = subtotalCents + taxCents;

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);

        if (!selectedEventId) {
            setError("Please select an event.");
            return;
        }
        if (!selectedCustomerId) {
            setError("Please select a customer.");
            return;
        }

        const validItems = lineItems.filter(
            (item) => item.qty > 0 && (item.description.trim() || item.inventoryId),
        );

        if (validItems.length === 0) {
            setError("At least one line item is required.");
            return;
        }

        setSaving(true);
        try {
            const res = await fetch("/api/quotations", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    eventId: Number(selectedEventId),
                    customerId: Number(selectedCustomerId),
                    lineItems: validItems.map((item) => ({
                        inventoryId: item.inventoryId,
                        description: item.description.trim(),
                        qty: item.qty,
                        unitPrice: item.unitPrice,
                    })),
                    notes: notes.trim() || null,
                }),
            });

            if (!res.ok) {
                const data = await res.json();
                setError(data.error ?? "Failed to create quotation.");
                return;
            }

            router.refresh();
            onClose();
        } catch {
            setError("Network error. Please try again.");
        } finally {
            setSaving(false);
        }
    }

    const inputClass =
        "mt-1 h-9 w-full rounded-lg border border-gray-200 px-3 text-sm text-gray-900 shadow-sm focus:border-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-300";
    const selectClass =
        "mt-1 h-9 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 shadow-sm focus:border-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-300";

    return (
        <Modal
            open={open}
            title="New Quotation"
            onClose={onClose}
            maxWidth="max-w-2xl"
        >
            {loadingData ? (
                <div className="py-8 text-center text-sm text-gray-400">
                    Loading…
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                    {/* Customer + Event */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="block text-xs font-medium text-gray-700">
                                Customer <span className="text-red-500">*</span>
                            </label>
                            <select
                                value={selectedCustomerId}
                                onChange={(e) => {
                                    setSelectedCustomerId(e.target.value);
                                    setSelectedEventId("");
                                }}
                                className={selectClass}
                            >
                                <option value="">— Select customer —</option>
                                {customers.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.company
                                            ? `${c.name} (${c.company})`
                                            : c.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700">
                                Event <span className="text-red-500">*</span>
                            </label>
                            <select
                                value={selectedEventId}
                                onChange={(e) => setSelectedEventId(e.target.value)}
                                className={selectClass}
                                disabled={!selectedCustomerId}
                            >
                                <option value="">
                                    {!selectedCustomerId
                                        ? "Select a customer first"
                                        : filteredEvents.length === 0
                                          ? "No events for this customer"
                                          : "— Select event —"}
                                </option>
                                {filteredEvents.map((ev) => (
                                    <option key={ev.id} value={ev.id}>
                                        {ev.name} ({ev.date})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Line Items */}
                    <div>
                        <label className="block text-xs font-medium text-gray-700">
                            Line Items <span className="text-red-500">*</span>
                        </label>

                        {/* Header row */}
                        <div className="mt-1 grid grid-cols-12 gap-3 px-3 text-xs font-medium uppercase tracking-wide text-gray-500">
                            <div className="col-span-3">Item</div>
                            <div className="col-span-3">Description</div>
                            <div className="col-span-2">Qty</div>
                            <div className="col-span-2">Unit Price</div>
                            <div className="col-span-1 text-right">Total</div>
                            <div className="col-span-1" />
                        </div>

                        {lineItems.map((item) => (
                            <LineItemRow
                                key={item._cid}
                                item={item}
                                inventoryOptions={inventoryOptions}
                                onChange={updateItem}
                                onDelete={() => removeItem(item._cid)}
                                isNew
                            />
                        ))}

                        <button
                            type="button"
                            onClick={addItem}
                            className="mt-2 w-full rounded-lg border border-dashed border-gray-300 py-2 text-xs font-medium text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-700"
                        >
                            + Add line item
                        </button>
                    </div>

                    {/* Totals */}
                    <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                        <div className="flex justify-between text-sm text-gray-600">
                            <span>Subtotal</span>
                            <span>{formatCurrency(subtotalCents)}</span>
                        </div>
                        <div className="mt-1 flex justify-between text-sm text-gray-600">
                            <span>Tax (10%)</span>
                            <span>{formatCurrency(taxCents)}</span>
                        </div>
                        <div className="mt-2 flex justify-between border-t border-gray-200 pt-2 text-sm font-semibold text-gray-900">
                            <span>Total</span>
                            <span>{formatCurrency(totalCents)}</span>
                        </div>
                    </div>

                    {/* Notes */}
                    <div>
                        <label className="block text-xs font-medium text-gray-700">
                            Notes
                        </label>
                        <textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={2}
                            placeholder="Optional notes…"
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
                            disabled={saving}
                            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {saving ? "Creating…" : "Create Quotation"}
                        </button>
                    </div>
                </form>
            )}
        </Modal>
    );
}
