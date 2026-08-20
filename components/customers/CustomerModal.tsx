"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import type { customers } from "@/lib/db/schema";

type Customer = typeof customers.$inferSelect;

const CUSTOMER_TYPES = [
    "Individual",
    "Corporate",
    "Government",
    "Other",
] as const;

interface CustomerModalProps {
    open: boolean;
    /** null = create mode, Customer = edit mode */
    customer: Customer | null;
    onClose: () => void;
}

interface FormState {
    name: string;
    company: string;
    email: string;
    phone: string;
    type: string;
    notes: string;
}

const EMPTY_FORM: FormState = {
    name: "",
    company: "",
    email: "",
    phone: "",
    type: "",
    notes: "",
};

export function CustomerModal({
    open,
    customer,
    onClose,
}: CustomerModalProps) {
    const router = useRouter();
    const isEdit = !!customer;

    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Sync form whenever modal opens or edit target changes
    useEffect(() => {
        if (customer) {
            setForm({
                name: customer.name,
                company: customer.company ?? "",
                email: customer.email,
                phone: customer.phone ?? "",
                type: customer.type ?? "",
                notes: customer.notes ?? "",
            });
        } else {
            setForm(EMPTY_FORM);
        }
        setError(null);
    }, [customer, open]);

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
        if (!form.email.trim()) {
            setError("Email is required.");
            return;
        }

        setLoading(true);
        try {
            const url = isEdit
                ? `/api/customers/${customer.id}`
                : "/api/customers";
            const method = isEdit ? "PUT" : "POST";

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: form.name.trim(),
                    company: form.company.trim() || null,
                    email: form.email.trim(),
                    phone: form.phone.trim() || null,
                    type: form.type.trim() || null,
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

    return (
        <Modal
            open={open}
            title={isEdit ? "Edit Customer" : "New Customer"}
            onClose={onClose}
        >
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {/* Name + Company */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label className="block text-xs font-medium text-gray-700">
                            Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={form.name}
                            onChange={field("name")}
                            placeholder="Full name"
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-700">
                            Company
                        </label>
                        <input
                            type="text"
                            value={form.company}
                            onChange={field("company")}
                            placeholder="Company name"
                            className={inputClass}
                        />
                    </div>
                </div>

                {/* Email + Phone */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label className="block text-xs font-medium text-gray-700">
                            Email <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="email"
                            value={form.email}
                            onChange={field("email")}
                            placeholder="email@example.com"
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-700">
                            Phone
                        </label>
                        <input
                            type="tel"
                            value={form.phone}
                            onChange={field("phone")}
                            placeholder="+1 555 000 0000"
                            className={inputClass}
                        />
                    </div>
                </div>

                {/* Type */}
                <div>
                    <label className="block text-xs font-medium text-gray-700">
                        Type
                    </label>
                    <select
                        value={form.type}
                        onChange={field("type")}
                        className="mt-1 h-9 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 shadow-sm focus:border-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-300"
                    >
                        <option value="">— Select type —</option>
                        {CUSTOMER_TYPES.map((t) => (
                            <option key={t} value={t}>
                                {t}
                            </option>
                        ))}
                    </select>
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
                                : "Create customer"}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
