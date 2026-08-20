// ─────────────────────────────────────────────────────────────────────────────
// DataTable — generic, typed table for admin dashboard pages.
//
// Usage:
//   <DataTable
//     columns={[
//       { key: "name", header: "Name" },
//       { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
//     ]}
//     rows={events}
//     rowKey={(row) => row.id}
//     emptyState={<EmptyState title="No events yet" description="Create your first event." />}
//   />
// ─────────────────────────────────────────────────────────────────────────────

export interface Column<T> {
    key: keyof T | string;
    header: string;
    /** Custom cell renderer. Falls back to `String(row[key])` */
    render?: (row: T) => React.ReactNode;
    /** Extra className on <th> and <td> */
    className?: string;
}

interface DataTableProps<T> {
    columns: Column<T>[];
    rows: T[];
    /** Stable key per row, e.g. (row) => row.id */
    rowKey: (row: T) => string | number;
    /** Rendered when rows is empty */
    emptyState?: React.ReactNode;
    /** Optional trailing cell per row for actions (edit, delete, etc.) */
    renderActions?: (row: T) => React.ReactNode;
    /** Optional actions column header label */
    actionsLabel?: string;
}

export function DataTable<T>({
    columns,
    rows,
    rowKey,
    emptyState,
    renderActions,
    actionsLabel = "Actions",
}: DataTableProps<T>) {
    return (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                    <thead className="bg-gray-50">
                        <tr>
                            {columns.map((col) => (
                                <th
                                    key={String(col.key)}
                                    scope="col"
                                    className={[
                                        "px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500",
                                        col.className ?? "",
                                    ].join(" ")}
                                >
                                    {col.header}
                                </th>
                            ))}
                            {renderActions && (
                                <th
                                    scope="col"
                                    className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wide text-gray-500"
                                >
                                    {actionsLabel}
                                </th>
                            )}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {rows.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={
                                        columns.length + (renderActions ? 1 : 0)
                                    }
                                    className="px-4 py-12 text-center"
                                >
                                    {emptyState ?? (
                                        <span className="text-sm text-gray-400">
                                            No data
                                        </span>
                                    )}
                                </td>
                            </tr>
                        ) : (
                            rows.map((row) => (
                                <tr
                                    key={rowKey(row)}
                                    className="group transition-colors hover:bg-gray-50"
                                >
                                    {columns.map((col) => (
                                        <td
                                            key={String(col.key)}
                                            className={[
                                                "px-4 py-3 text-gray-700",
                                                col.className ?? "",
                                            ].join(" ")}
                                        >
                                            {col.render
                                                ? col.render(row)
                                                : String(
                                                    (
                                                        row as Record<
                                                            string,
                                                            unknown
                                                        >
                                                    )[String(col.key)] ?? "—",
                                                )}
                                        </td>
                                    ))}
                                    {renderActions && (
                                        <td className="px-4 py-3 text-right">
                                            {renderActions(row)}
                                        </td>
                                    )}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
