"use client";

import { Modal } from "@/components/ui/Modal";

interface ConfirmDialogProps {
    open: boolean;
    title?: string;
    message: string;
    onCancel: () => void;
    onConfirm: () => void;
    loading?: boolean;
}

export function ConfirmDialog({
    open,
    title = "Are you sure?",
    message,
    onCancel,
    onConfirm,
    loading = false,
}: ConfirmDialogProps) {
    return (
        <Modal
            open={open}
            title={title}
            onClose={onCancel}
            maxWidth="max-w-sm"
        >
            <p className="text-sm text-gray-600">{message}</p>

            <div className="mt-6 flex justify-end gap-3">
                <button
                    onClick={onCancel}
                    disabled={loading}
                    className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
                >
                    Cancel
                </button>
                <button
                    onClick={onConfirm}
                    disabled={loading}
                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {loading ? "Deleting…" : "Delete"}
                </button>
            </div>
        </Modal>
    );
}
