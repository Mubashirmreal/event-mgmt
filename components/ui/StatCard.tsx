import type { LucideIcon } from "lucide-react";

interface StatCardProps {
    label: string;
    value: string | number;
    Icon?: LucideIcon;
    hint?: string;
}

export function StatCard({ label, value, Icon, hint }: StatCardProps) {
    return (
        <div className="rounded-xl border border-gray-200 bg-white px-5 py-5">
            <div className="flex items-start justify-between">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                    {label}
                </p>
                {Icon && (
                    <span className="rounded-lg bg-gray-50 p-1.5">
                        <Icon size={15} className="text-gray-400" />
                    </span>
                )}
            </div>
            <p className="mt-2 text-3xl font-semibold text-gray-900">{value}</p>
            {hint && (
                <p className="mt-1.5 text-xs text-gray-400">{hint}</p>
            )}
        </div>
    );
}
