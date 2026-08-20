"use client";

import { useState } from "react";
import { EventTable } from "@/components/events/EventTable";
import { EventModal } from "@/components/events/EventModal";
import type { events } from "@/lib/db/schema";

type Event = typeof events.$inferSelect;

interface EventsClientProps {
    initialEvents: {
        id: number;
        name: string;
        customerId: number;
        customerName: string;
        date: string;
        venue: string | null;
        type: string | null;
        status: string;
        budget: number | null;
        notes: string | null;
        createdAt: Date;
    }[];
}

export function EventsClient({ initialEvents }: EventsClientProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editEvent, setEditEvent] = useState<Event | null>(null);

    function openCreate() {
        setEditEvent(null);
        setModalOpen(true);
    }

    function openEdit(event: Event) {
        setEditEvent(event);
        setModalOpen(true);
    }

    function close() {
        setModalOpen(false);
        setEditEvent(null);
    }

    return (
        <>
            <EventTable initialEvents={initialEvents} onNew={openCreate} onEdit={openEdit} />
            <EventModal open={modalOpen} event={editEvent} onClose={close} />
        </>
    );
}
