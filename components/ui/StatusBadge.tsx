// ─────────────────────────────────────────────────────────────────────────────
// StatusBadge
// Pill badge for event and quotation statuses.
// Extend STATUS_STYLES to add new statuses without changing component logic.
// ─────────────────────────────────────────────────────────────────────────────

const STATUS_STYLES: Record<string, string> = {
    // Event statuses
    Enquiry: "bg-blue-50 text-blue-700 ring-blue-200",
    Quoted: "bg-purple-50 text-purple-700 ring-purple-200",
    Confirmed: "bg-green-50 text-green-700 ring-green-200",
    "In Progress": "bg-yellow-50 text-yellow-700 ring-yellow-200",
    Completed: "bg-gray-100 text-gray-600 ring-gray-200",
    Cancelled: "bg-red-50 text-red-600 ring-red-200",

    // Quotation statuses
    Draft: "bg-gray-50 text-gray-500 ring-gray-200",
    Sent: "bg-blue-50 text-blue-700 ring-blue-200",
    Accepted: "bg-green-50 text-green-700 ring-green-200",
    Rejected: "bg-red-50 text-red-600 ring-red-200",
};

const FALLBACK_STYLE = "bg-gray-100 text-gray-500 ring-gray-200";

interface StatusBadgeProps {
    status: string;
    className?: string;
}

export function StatusBadge({ status, className = "" }: StatusBadgeProps) {
    const style = STATUS_STYLES[status] ?? FALLBACK_STYLE;

    return (
        <span
            className={[
                "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
                style,
                className,
            ].join(" ")}
        >
            {status}
        </span>
    );
}
