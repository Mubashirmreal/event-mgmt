"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import type { inventory } from "@/lib/db/schema";

type InventoryItem = typeof inventory.$inferSelect;

interface AvailabilityCheckerProps {
    item: InventoryItem;
    onClose: () => void;
}

interface AvailabilityResult {
    total: number;
    allocated: number;
    available: number;
}

export function AvailabilityChecker({
    item,
    onClose,
}: AvailabilityCheckerProps) {
    const [date, setDate] = useState("");
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<AvailabilityResult | null>(null);
    const [error, setError] = useState<string | null>(null);

    async function check() {
        if (!date) {
            setError("Please select a date.");
            return;
        }
        setLoading(true);
        setResult(null);
        setError(null);

        try {
            const res = await fetch(
                `/api/inventory/${item.id}/availability?date=${date}`,
            );
            const data = await res.json();

            if (!res.ok) {
                setError(data.error ?? "Failed to check availability.");
                return;
            }

            setResult(data as AvailabilityResult);
        } catch {
            setError("Network error. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    function handleDateChange(e: React.ChangeEvent<HTMLInputElement>) {
        setDate(e.target.value);
        // Clear previous result when date changes
        setResult(null);
        setError(null);
    }

    function availabilityColor(available: number, total: number) {
        if (available === 0) return "text-red-600";
        if (available < total * 0.25) return "text-yellow-600";
        return "text-green-600";
    }

    return (
        <Modal
            open={true}
            title={`Availability — ${item.name}`}
            onClose={onClose}
            maxWidth="max-w-sm"
        >
            <div className="space-y-4">
                <p className="text-sm text-gray-500">
                    Check how many units are available on a given date.
                </p>

                {/* Date picker + check button */}
                <div className="flex gap-2">
                    <input
                        type="date"
                        value={date}
                        onChange={handleDateChange}
                        className="h-9 flex-1 rounded-lg border border-gray-200 px-3 text-sm text-gray-900 shadow-sm focus:border-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-300"
                    />
                    <button
                        onClick={check}
                        disabled={loading || !date}
                        className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {loading ? "Checking…" : "Check"}
                    </button>
                </div>

                {/* Error */}
                {error && (
                    <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                        {error}
                    </p>
                )}

                {/* Result */}
                {result && (
                    <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                        <dl className="space-y-2">
                            <div className="flex items-center justify-between">
                                <dt className="text-sm text-gray-500">
                                    Total stock
                                </dt>
                                <dd className="text-sm font-medium text-gray-900">
                                    {result.total}
                                    {item.unit ? ` ${item.unit}` : ""}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between">
                                <dt className="text-sm text-gray-500">
                                    Allocated
                                </dt>
                                <dd className="text-sm font-medium text-gray-900">
                                    {result.allocated}
                                    {item.unit ? ` ${item.unit}` : ""}
                                </dd>
                            </div>
                            <div className="my-1 border-t border-gray-200" />
                            <div className="flex items-center justify-between">
                                <dt className="text-sm font-semibold text-gray-700">
                                    Available
                                </dt>
                                <dd
                                    className={`text-base font-bold ${availabilityColor(result.available, result.total)}`}
                                >
                                    {result.available}
                                    {item.unit ? ` ${item.unit}` : ""}
                                </dd>
                            </div>
                        </dl>

                        {result.available === 0 && (
                            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
                                Fully allocated on this date.
                            </p>
                        )}
                    </div>
                )}

                <div className="flex justify-end">
                    <button
                        onClick={onClose}
                        className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                    >
                        Close
                    </button>
                </div>
            </div>
        </Modal>
    );
}
