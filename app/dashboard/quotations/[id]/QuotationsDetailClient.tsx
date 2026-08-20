"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Download, FileText } from "lucide-react";
import { pdf } from "@react-pdf/renderer";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { QuoteBuilder } from "@/components/quotations/QuoteBuilder";
import { QuotePDF } from "@/components/quotations/QuotePDF";
import {
    QUOTE_STATUSES,
    QUOTE_STATUS_TRANSITIONS,
    canTransitionQuoteStatus,
    isQuoteStatus,
} from "@/lib/quotations";
import type { QuoteStatus } from "@/lib/quotations";
import { formatCurrency } from "@/lib/utils";

interface QuoteDetailData {
    id: number;
    eventId: number;
    customerId: number;
    status: string;
    subtotal: number | null;
    tax: number | null;
    total: number | null;
    notes: string | null;
    createdAt: Date;
    eventName: string;
    eventDate: string;
    eventVenue: string | null;
    eventType: string | null;
    customerName: string;
    customerCompany: string | null;
    customerEmail: string | null;
    customerPhone: string | null;
    customerType: string | null;
    lineItems: {
        id: number;
        inventoryId: number | null;
        description: string | null;
        qty: number;
        unitPrice: number | null;
        total: number | null;
        inventoryName: string | null;
        inventoryCategory: string | null;
        inventoryUnit: string | null;
    }[];
}

interface QuoteDetailPageProps {
    quoteId: number;
}

export function QuoteDetailClient({ quoteId }: QuoteDetailPageProps) {
    const router = useRouter();

    const [quote, setQuote] = useState<QuoteDetailData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [transitioning, setTransitioning] = useState<string | null>(null);
    const [transitionError, setTransitionError] = useState<string | null>(null);

    const [pdfLoading, setPdfLoading] = useState(false);

    // Fetch quote data
    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        fetch(`/api/quotations/${quoteId}`)
            .then((res) => {
                if (!res.ok) throw new Error("Failed to load quotation");
                return res.json();
            })
            .then((data) => {
                if (!cancelled) setQuote(data);
            })
            .catch((err) => {
                if (!cancelled) setError(err.message);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [quoteId]);

    async function handleTransition(nextStatus: QuoteStatus) {
        setTransitioning(nextStatus);
        setTransitionError(null);

        try {
            const res = await fetch(`/api/quotations/${quoteId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: nextStatus }),
            });

            if (!res.ok) {
                const data = await res.json();
                setTransitionError(data.error ?? "Failed to update status.");
                return;
            }

            // Refresh the full quote data
            const refreshed = await fetch(`/api/quotations/${quoteId}`);
            if (refreshed.ok) {
                const data = await refreshed.json();
                setQuote(data);
            }
            router.refresh();
        } catch {
            setTransitionError("Network error. Please try again.");
        } finally {
            setTransitioning(null);
        }
    }

    async function handleDownloadPDF() {
        if (!quote) return;
        setPdfLoading(true);

        try {
            const blob = await pdf(
                <QuotePDF quote={{
                    id: quote.id,
                    status: quote.status,
                    subtotal: quote.subtotal,
                    tax: quote.tax,
                    total: quote.total,
                    notes: quote.notes,
                    createdAt: quote.createdAt,
                    eventName: quote.eventName,
                    eventDate: quote.eventDate,
                    eventVenue: quote.eventVenue,
                    eventType: quote.eventType,
                    customerName: quote.customerName,
                    customerCompany: quote.customerCompany,
                    customerEmail: quote.customerEmail,
                    customerPhone: quote.customerPhone,
                    lineItems: quote.lineItems.map((li) => ({
                        description: li.description,
                        qty: li.qty,
                        unitPrice: li.unitPrice,
                        total: li.total,
                    })),
                }} />,
            ).toBlob();

            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `quote-${quote.id}-${quote.eventName.replace(/\s+/g, "-").toLowerCase()}.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch {
            setTransitionError("Failed to generate PDF. Please try again.");
        } finally {
            setPdfLoading(false);
        }
    }

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="flex items-center gap-3">
                    <Link
                        href="/dashboard/quotations"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-400 transition-colors hover:bg-gray-50 hover:text-gray-600"
                        aria-label="Back to quotations"
                    >
                        <ArrowLeft size={15} />
                    </Link>
                    <PageHeader title="Loading…" />
                </div>
                <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
                    <p className="text-sm text-gray-400">Loading quotation…</p>
                </div>
            </div>
        );
    }

    if (error || !quote) {
        return (
            <div className="space-y-6">
                <div className="flex items-center gap-3">
                    <Link
                        href="/dashboard/quotations"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-400 transition-colors hover:bg-gray-50 hover:text-gray-600"
                        aria-label="Back to quotations"
                    >
                        <ArrowLeft size={15} />
                    </Link>
                    <PageHeader title="Quotation not found" />
                </div>
                <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
                    <p className="text-sm font-medium text-gray-700">
                        {error ?? "This quotation could not be found."}
                    </p>
                    <Link
                        href="/dashboard/quotations"
                        className="mt-5 inline-flex rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-700"
                    >
                        Back to Quotations
                    </Link>
                </div>
            </div>
        );
    }

    const allowedNext = isQuoteStatus(quote.status)
        ? QUOTE_STATUS_TRANSITIONS[quote.status]
        : [];
    const canTransition = allowedNext.length > 0;

    const detailFields = [
        { label: "Quote #", value: `#${quote.id}` },
        { label: "Status", value: quote.status, isBadge: true },
        { label: "Event", value: quote.eventName },
        { label: "Date", value: quote.eventDate },
        { label: "Venue", value: quote.eventVenue ?? "—" },
        { label: "Type", value: quote.eventType ?? "—" },
        { label: "Customer", value: quote.customerName },
        { label: "Company", value: quote.customerCompany ?? "—" },
        { label: "Email", value: quote.customerEmail ?? "—" },
        { label: "Phone", value: quote.customerPhone ?? "—" },
        { label: "Subtotal", value: formatCurrency(quote.subtotal) },
        { label: "Tax (10%)", value: formatCurrency(quote.tax) },
        { label: "Total", value: formatCurrency(quote.total) },
        {
            label: "Created",
            value: new Date(quote.createdAt).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
            }),
        },
    ];

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center gap-3">
                <Link
                    href="/dashboard/quotations"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-400 transition-colors hover:bg-gray-50 hover:text-gray-600"
                    aria-label="Back to quotations"
                >
                    <ArrowLeft size={15} />
                </Link>
                <PageHeader
                    title={`Quotation #${quote.id}`}
                    subtitle={`${quote.eventName} — ${quote.customerName}`}
                    actions={
                        <div className="flex items-center gap-2">
                            <StatusBadge status={quote.status} />
                            <button
                                onClick={handleDownloadPDF}
                                disabled={pdfLoading}
                                className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
                            >
                                <Download size={14} />
                                {pdfLoading ? "Generating…" : "PDF"}
                            </button>
                        </div>
                    }
                />
            </div>

            {/* Summary */}
            <div className="rounded-xl border border-gray-200 bg-white p-6">
                <div className="mb-4 flex items-center gap-2">
                    <FileText size={16} className="text-gray-400" />
                    <h2 className="text-sm font-semibold text-gray-900">
                        Quotation Summary
                    </h2>
                </div>

                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {detailFields.map(({ label, value, isBadge }) => (
                        <div key={label}>
                            <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                {label}
                            </dt>
                            <dd className="mt-1 text-sm text-gray-800">
                                {isBadge ? (
                                    <StatusBadge status={value as string} />
                                ) : (
                                    value
                                )}
                            </dd>
                        </div>
                    ))}

                    {quote.notes && (
                        <div className="sm:col-span-2 xl:col-span-4">
                            <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                Notes
                            </dt>
                            <dd className="mt-1 whitespace-pre-wrap text-sm text-gray-800">
                                {quote.notes}
                            </dd>
                        </div>
                    )}
                </dl>
            </div>

            {/* Status transitions */}
            {canTransition && (
                <div className="rounded-xl border border-gray-200 bg-white p-6">
                    <h2 className="text-sm font-semibold text-gray-900">
                        Update Status
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Current status: {quote.status}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                        {allowedNext.map((next) => (
                            <button
                                key={next}
                                onClick={() => handleTransition(next)}
                                disabled={transitioning !== null}
                                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                                    next === "Rejected"
                                        ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                                        : "bg-gray-900 text-white hover:bg-gray-700"
                                }`}
                            >
                                {transitioning === next
                                    ? "Updating…"
                                    : `Mark as ${next}`}
                            </button>
                        ))}
                    </div>
                    {transitionError && (
                        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                            {transitionError}
                        </p>
                    )}
                </div>
            )}

            {!canTransition &&
                quote.status !== "Draft" && (
                    <div className="rounded-xl border border-gray-200 bg-white p-6">
                        <p className="text-sm text-gray-400">
                            This quotation has reached a terminal status — no
                            further transitions available.
                        </p>
                    </div>
                )}

            {/* Line Items Editor */}
            <div className="rounded-xl border border-gray-200 bg-white p-6">
                <h2 className="mb-4 text-sm font-semibold text-gray-900">
                    Line Items
                </h2>
                <QuoteBuilder
                    quoteId={quote.id}
                    initialLineItems={quote.lineItems.map((li) => ({
                        id: li.id,
                        inventoryId: li.inventoryId,
                        description: li.description,
                        qty: li.qty,
                        unitPrice: li.unitPrice,
                        total: li.total,
                        inventoryName: li.inventoryName ?? undefined,
                        inventoryUnit: li.inventoryUnit ?? undefined,
                    }))}
                />
            </div>
        </div>
    );
}
