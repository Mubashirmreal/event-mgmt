"use client";

import { useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { CustomerTable } from "@/components/customers/CustomerTable";
import { CustomerModal } from "@/components/customers/CustomerModal";
import type { customers } from "@/lib/db/schema";

type Customer = typeof customers.$inferSelect;

interface CustomersClientProps {
    initialCustomers: Customer[];
}

export function CustomersClient({ initialCustomers }: CustomersClientProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editTarget, setEditTarget] = useState<Customer | null>(null);

    function openCreate() {
        setEditTarget(null);
        setModalOpen(true);
    }

    function openEdit(customer: Customer) {
        setEditTarget(customer);
        setModalOpen(true);
    }

    function closeModal() {
        setModalOpen(false);
        setEditTarget(null);
    }

    return (
        <div className="space-y-6">
            <PageHeader
                title="Customers"
                subtitle={`${initialCustomers.length} customer${initialCustomers.length !== 1 ? "s" : ""}`}
                actions={
                    <button
                        onClick={openCreate}
                        className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-700"
                    >
                        + New Customer
                    </button>
                }
            />

            <CustomerTable customers={initialCustomers} onEdit={openEdit} />

            <CustomerModal
                open={modalOpen}
                customer={editTarget}
                onClose={closeModal}
            />
        </div>
    );
}
