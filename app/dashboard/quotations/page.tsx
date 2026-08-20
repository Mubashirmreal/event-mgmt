import { desc, eq } from "drizzle-orm";
import { QuotationsClient } from "./QuotationsClient";
import { PageHeader } from "@/components/ui/PageHeader";
import { db } from "@/lib/db";
import { customers, events, quotations } from "@/lib/db/schema";

export const metadata = { title: "Quotations — Event Mgmt" };

export default async function QuotationsPage() {
    const quoteRows = await db
        .select({
            id: quotations.id,
            eventId: quotations.eventId,
            customerId: quotations.customerId,
            status: quotations.status,
            subtotal: quotations.subtotal,
            tax: quotations.tax,
            total: quotations.total,
            notes: quotations.notes,
            createdAt: quotations.createdAt,
            eventName: events.name,
            customerName: customers.name,
            customerCompany: customers.company,
        })
        .from(quotations)
        .innerJoin(events, eq(quotations.eventId, events.id))
        .innerJoin(customers, eq(quotations.customerId, customers.id))
        .orderBy(desc(quotations.createdAt));

    return (
        <div className="space-y-6">
            <PageHeader
                title="Quotations"
                subtitle={`${quoteRows.length} quotation${quoteRows.length !== 1 ? "s" : ""}`}
            />
            <QuotationsClient initialQuotes={quoteRows} />
        </div>
    );
}
