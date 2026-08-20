import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Combines class names using clsx and resolves Tailwind conflicts via tailwind-merge.
 */
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

// ────────────────────────────────────────────────────────────
// Currency utilities — all money stored as cents (integer)
// ────────────────────────────────────────────────────────────

/** Format cents → "₹1,234.56" or "—" if null/zero */
export function formatCurrency(cents: number | null | undefined): string {
    if (cents == null || cents === 0) return "₹0";
    return `₹${(cents / 100).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

/** Format cents → "₹1,234" (no decimals, for KPI cards) */
export function formatCurrencyShort(cents: number | null | undefined): string {
    if (cents == null || cents === 0) return "₹0";
    return `₹${(cents / 100).toLocaleString("en-IN", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    })}`;
}

/** Convert cents → "1234.56" string for input fields */
export function centsToInput(cents: number | null): string {
    if (cents == null) return "";
    return (cents / 100).toFixed(2);
}

/** Convert input string ("1234.56") → cents integer */
export function inputToCents(raw: string): number | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const n = parseFloat(trimmed);
    if (isNaN(n) || n < 0) return null;
    return Math.round(n * 100);
}
