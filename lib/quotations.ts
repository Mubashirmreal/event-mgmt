import { formatCurrency } from "@/lib/utils";

export const QUOTE_STATUSES = [
    "Draft",
    "Sent",
    "Accepted",
    "Rejected",
] as const;

export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const QUOTE_STATUS_TRANSITIONS: Record<QuoteStatus, QuoteStatus[]> = {
    Draft: ["Sent", "Rejected"],
    Sent: ["Accepted", "Rejected"],
    Accepted: [],
    Rejected: [],
};

export function isQuoteStatus(value: unknown): value is QuoteStatus {
    return QUOTE_STATUSES.includes(value as QuoteStatus);
}

export function canTransitionQuoteStatus(from: QuoteStatus, to: QuoteStatus) {
    return QUOTE_STATUS_TRANSITIONS[from].includes(to);
}

/** Re-export of formatCurrency for quotation-specific usage */
export { formatCurrency as formatQuoteCurrency };
