"use client";

import { useState } from "react";
import { QuoteTable } from "@/components/quotations/QuoteTable";
import { QuoteModal } from "@/components/quotations/QuoteModal";

interface QuotationsClientProps {
    initialQuotes: {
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
        customerName: string;
        customerCompany: string | null;
    }[];
}

export function QuotationsClient({ initialQuotes }: QuotationsClientProps) {
    const [modalOpen, setModalOpen] = useState(false);

    function openCreate() {
        setModalOpen(true);
    }

    function close() {
        setModalOpen(false);
    }

    return (
        <>
            <QuoteTable initialQuotes={initialQuotes} onNew={openCreate} />
            <QuoteModal open={modalOpen} onClose={close} />
        </>
    );
}
