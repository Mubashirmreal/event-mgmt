import { desc, eq } from "drizzle-orm";
import { EventsClient } from "./EventsClient";
import { PageHeader } from "@/components/ui/PageHeader";
import { db } from "@/lib/db";
import { customers, events } from "@/lib/db/schema";

export const metadata = { title: "Events — Event Mgmt" };

export default async function EventsPage() {
    const eventRows = await db
        .select({
            id: events.id,
            name: events.name,
            customerId: events.customerId,
            customerName: customers.name,
            date: events.date,
            venue: events.venue,
            type: events.type,
            status: events.status,
            budget: events.budget,
            notes: events.notes,
            createdAt: events.createdAt,
        })
        .from(events)
        .innerJoin(customers, eq(events.customerId, customers.id))
        .orderBy(desc(events.createdAt));

    return (
        <div className="space-y-6">
            <PageHeader
                title="Events"
                subtitle={`${eventRows.length} event${eventRows.length !== 1 ? "s" : ""}`}
            />
            <EventsClient initialEvents={eventRows} />
        </div>
    );
}
