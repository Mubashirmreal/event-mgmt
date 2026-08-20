import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
    title: string;
    description?: string;
    actionLabel?: string;
    onAction?: () => void;
    Icon?: LucideIcon;
}

export function EmptyState({
    title,
    description,
    actionLabel,
    onAction,
    Icon,
}: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
            {Icon && (
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
                    <Icon size={22} className="text-gray-400" />
                </div>
            )}

            <p className="text-sm font-medium text-gray-700">{title}</p>

            {description && (
                <p className="mt-1 text-xs text-gray-400">{description}</p>
            )}

            {actionLabel && onAction && (
                <button
                    onClick={onAction}
                    className="mt-5 rounded-lg bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-800"
                >
                    {actionLabel}
                </button>
            )}
        </div>
    );
}
