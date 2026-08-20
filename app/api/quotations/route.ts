import { NextRequest, NextResponse } from "next/server";
import { desc, eq, and } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { customers, events, quotations, quoteLineItems } from "@/lib/db/schema";
import { isQuoteStatus } from "@/lib/quotations";

// ── GET /api/quotations ─────────────────────────────────────────────────────
// Lists all quotations with event name + customer name. Supports ?status= filter.
export async function GET(req: NextRequest) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const searchParams = new URL(req.url).searchParams;
        const status = searchParams.get("status")?.trim();

        const filters = [];
        if (status) filters.push(eq(quotations.status, status));

        const rows = await db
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
            .where(filters.length ? and(...filters) : undefined)
            .orderBy(desc(quotations.createdAt));

        return NextResponse.json(rows);
    } catch (err) {
        console.error("[GET /api/quotations]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}

// ── POST /api/quotations ────────────────────────────────────────────────────
// Creates a quotation + line items in one call.
// Body: { eventId, customerId, lineItems: [{inventoryId, description, qty, unitPrice}], notes }
// Tax is fixed at 10% of subtotal. All money in cents.
export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const body = await req.json();
        const { eventId, customerId, lineItems, notes } = body;

        // Validate required fields
        const parsedEventId = Number(eventId);
        if (!Number.isInteger(parsedEventId) || parsedEventId < 1) {
            return NextResponse.json(
                { error: "Valid eventId is required." },
                { status: 400 },
            );
        }

        const parsedCustomerId = Number(customerId);
        if (!Number.isInteger(parsedCustomerId) || parsedCustomerId < 1) {
            return NextResponse.json(
                { error: "Valid customerId is required." },
                { status: 400 },
            );
        }

        if (!Array.isArray(lineItems) || lineItems.length === 0) {
            return NextResponse.json(
                { error: "At least one line item is required." },
                { status: 400 },
            );
        }

        // Validate each line item
        const parsedLineItems: {
            inventoryId: number | null;
            description: string | null;
            qty: number;
            unitPrice: number;
            total: number;
        }[] = [];

        let subtotalCents = 0;

        for (const item of lineItems) {
            const qty = Number(item.qty);
            const unitPrice = Number(item.unitPrice);

            if (!Number.isInteger(qty) || qty < 1) {
                return NextResponse.json(
                    { error: "Each line item must have a positive integer qty." },
                    { status: 400 },
                );
            }

            if (isNaN(unitPrice) || unitPrice < 0) {
                return NextResponse.json(
                    { error: "Each line item must have a non-negative unitPrice (cents)." },
                    { status: 400 },
                );
            }

            const totalCents = Math.round(qty * unitPrice);
            subtotalCents += totalCents;

            // inventoryId can be null for free-form description items
            const inventoryId =
                item.inventoryId !== undefined && item.inventoryId !== null && item.inventoryId !== ""
                    ? Number(item.inventoryId)
                    : null;

            if (inventoryId !== null && (!Number.isInteger(inventoryId) || inventoryId < 1)) {
                return NextResponse.json(
                    { error: "Invalid inventoryId in line items." },
                    { status: 400 },
                );
            }

            parsedLineItems.push({
                inventoryId,
                description: item.description?.trim() || null,
                qty,
                unitPrice: Math.round(unitPrice),
                total: totalCents,
            });
        }

        // Verify event exists
        const [event] = await db
            .select({ id: events.id })
            .from(events)
            .where(eq(events.id, parsedEventId))
            .limit(1);

        if (!event) {
            return NextResponse.json(
                { error: "Event not found." },
                { status: 400 },
            );
        }

        // Verify customer exists
        const [customer] = await db
            .select({ id: customers.id })
            .from(customers)
            .where(eq(customers.id, parsedCustomerId))
            .limit(1);

        if (!customer) {
            return NextResponse.json(
                { error: "Customer not found." },
                { status: 400 },
            );
        }

        const taxCents = Math.round(subtotalCents * 0.1);
        const totalCents = subtotalCents + taxCents;

        // Insert quotation
        const [quote] = await db
            .insert(quotations)
            .values({
                eventId: parsedEventId,
                customerId: parsedCustomerId,
                status: "Draft",
                subtotal: subtotalCents,
                tax: taxCents,
                total: totalCents,
                notes: notes?.trim() || null,
            })
            .returning();

        // Insert line items
        const insertedLineItems = await db
            .insert(quoteLineItems)
            .values(
                parsedLineItems.map((item) => ({
                    quoteId: quote.id,
                    inventoryId: item.inventoryId,
                    description: item.description,
                    qty: item.qty,
                    unitPrice: item.unitPrice,
                    total: item.total,
                })),
            )
            .returning();

        return NextResponse.json(
            {
                ...quote,
                lineItems: insertedLineItems,
            },
            { status: 201 },
        );
    } catch (err) {
        console.error("[POST /api/quotations]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}
