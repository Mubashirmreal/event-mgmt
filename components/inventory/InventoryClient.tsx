"use client";

import { useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { InventoryTable } from "@/components/inventory/InventoryTable";
import { InventoryModal } from "@/components/inventory/InventoryModal";
import type { inventory } from "@/lib/db/schema";

type InventoryItem = typeof inventory.$inferSelect;

interface InventoryClientProps {
    initialItems: InventoryItem[];
}

export function InventoryClient({ initialItems }: InventoryClientProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editTarget, setEditTarget] = useState<InventoryItem | null>(null);

    function openCreate() {
        setEditTarget(null);
        setModalOpen(true);
    }

    function openEdit(item: InventoryItem) {
        setEditTarget(item);
        setModalOpen(true);
    }

    function closeModal() {
        setModalOpen(false);
        setEditTarget(null);
    }

    return (
        <div className="space-y-6">
            <PageHeader
                title="Inventory"
                subtitle={`${initialItems.length} item${initialItems.length !== 1 ? "s" : ""}`}
                actions={
                    <button
                        onClick={openCreate}
                        className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-700"
                    >
                        + New Item
                    </button>
                }
            />

            <InventoryTable items={initialItems} onEdit={openEdit} />

            <InventoryModal
                open={modalOpen}
                item={editTarget}
                onClose={closeModal}
            />
        </div>
    );
}
