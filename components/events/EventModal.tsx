"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { EVENT_STATUSES, type EventStatus } from "@/lib/events";
import type { events } from "@/lib/db/schema";
import { centsToInput, inputToCents } from "@/lib/utils";

type Event = typeof events.$inferSelect;

const EVENT_TYPES = [
    "Wedding",
    "Corporate",
    "Birthday",
    "Conference",
    "Gala",
    "Private Party",
    "Other",
];

interface CustomerOption {
    id: number;
    name: string;
    company: string | null;
}

interface EventModalProps {
    open: boolean;
    /** null = create mode, Event = edit mode */
    event: Event | null;
    onClose: () => void;
}

interface FormState {
    name: string;
    customerId: string;
    date: string;
    venue: string;
    type: string;
    status: string;
    budgetRupees: string;
    notes: string;
}

const EMPTY_FORM: FormState = {
    name: "",
    customerId: "",
    date: "",
    venue: "",
    type: "",
    status: "",
    budgetRupees: "",
    notes: "",
};

export function EventModal({ open, event: editEvent, onClose }: EventModalProps) {
    const router = useRouter();
    const isEdit = !!editEvent;

    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [customers, setCustomers] = useState<CustomerOption[]>([]);
    const [loadingCustomers, setLoadingCustomers] = useState(false);

    // Fetch customers for dropdown
    useEffect(() => {
        if (!open) return;
        let cancelled = false;
        setLoadingCustomers(true);
        fetch("/api/customers")
            .then((res) => {
                if (!res.ok) throw new Error("Failed to load customers");
                return res.json();
            })
            .then((data: CustomerOption[]) => {
                if (!cancelled) setCustomers(data);
            })
            .catch(() => {
                if (!cancelled) setCustomers([]);
            })
            .finally(() => {
                if (!cancelled) setLoadingCustomers(false);
            });
        return () => {
            cancelled = true;
        };
    }, [open]);

    // Sync form whenever modal opens or edit target changes
    useEffect(() => {
        if (editEvent) {
            setForm({
                name: editEvent.name,
                customerId: String(editEvent.customerId),
                date: editEvent.date,
                venue: editEvent.venue ?? "",
                type: editEvent.type ?? "",
                status: editEvent.status,
                budgetRupees: centsToInput(editEvent.budget),
                notes: editEvent.notes ?? "",
            });
        } else {
            setForm(EMPTY_FORM);
        }
        setError(null);
    }, [editEvent, open]);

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
            setError("Event name is required.");
            return;
        }
        if (!form.date.trim()) {
            setError("Date is required.");
            return;
        }
        if (!form.customerId) {
            setError("Customer is required.");
            return;
        }

        const budgetCents = inputToCents(form.budgetRupees);

        setLoading(true);
        try {
            const url = isEdit ? `/api/events/${editEvent.id}` : "/api/events";
            const method = isEdit ? "PUT" : "POST";

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: form.name.trim(),
                    customerId: Number(form.customerId),
                    date: form.date.trim(),
                    venue: form.venue.trim() || null,
                    type: form.type.trim() || null,
                    status: form.status.trim() || undefined,
                    budget: budgetCents,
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
            title={isEdit ? "Edit Event" : "New Event"}
            onClose={onClose}
            maxWidth="max-w-xl"
        >
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {/* Name + Date */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label className="block text-xs font-medium text-gray-700">
                            Event Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={form.name}
                            onChange={field("name")}
                            placeholder="e.g. Smith Wedding Reception"
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-700">
                            Date <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="date"
                            value={form.date}
                            onChange={field("date")}
                            className={inputClass}
                        />
                    </div>
                </div>

                {/* Customer + Venue */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label className="block text-xs font-medium text-gray-700">
                            Customer <span className="text-red-500">*</span>
                        </label>
                        <select
                            value={form.customerId}
                            onChange={field("customerId")}
                            className={selectClass}
                            disabled={loadingCustomers}
                        >
                            <option value="">
                                {loadingCustomers
                                    ? "Loading…"
                                    : "— Select customer —"}
                            </option>
                            {customers.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.company ? `${c.name} (${c.company})` : c.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-700">
                            Venue
                        </label>
                        <input
                            type="text"
                            value={form.venue}
                            onChange={field("venue")}
                            placeholder="e.g. Grand Ballroom"
                            className={inputClass}
                        />
                    </div>
                </div>

                {/* Type + Status */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label className="block text-xs font-medium text-gray-700">
                            Type
                        </label>
                        <select
                            value={form.type}
                            onChange={field("type")}
                            className={selectClass}
                        >
                            <option value="">— Select type —</option>
                            {EVENT_TYPES.map((t) => (
                                <option key={t} value={t}>
                                    {t}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-700">
                            Status
                        </label>
                        <select
                            value={form.status}
                            onChange={field("status")}
                            className={selectClass}
                        >
                            <option value="Enquiry">Enquiry</option>
                            {EVENT_STATUSES.filter(
                                (s) => s !== "Enquiry",
                            ).map((s) => (
                                <option key={s} value={s}>
                                    {s}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Budget */}
                <div>
                    <label className="block text-xs font-medium text-gray-700">
                        Budget (₹)
                    </label>
                    <div className="relative mt-1">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">
                            ₹
                        </span>
                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.budgetRupees}
                            onChange={field("budgetRupees")}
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
                        rows={3}
                        placeholder="Additional notes…"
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
                              : "Create event"}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
