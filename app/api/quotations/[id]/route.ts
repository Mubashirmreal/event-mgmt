import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import {
    customers,
    events,
    quotations,
    quoteLineItems,
    inventory,
} from "@/lib/db/schema";
import {
    canTransitionQuoteStatus,
    isQuoteStatus,
    QUOTE_STATUS_TRANSITIONS,
} from "@/lib/quotations";

type RouteContext = { params: { id: string } };

// ── GET /api/quotations/[id] ────────────────────────────────────────────────
// Returns full quote with line items, event details, customer details.
export async function GET(_req: NextRequest, { params }: RouteContext) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const id = Number(params.id);
        if (!Number.isInteger(id) || id < 1) {
            return NextResponse.json({ error: "Invalid id." }, { status: 400 });
        }

        const [quote] = await db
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
                eventDate: events.date,
                eventVenue: events.venue,
                eventType: events.type,
                customerName: customers.name,
                customerCompany: customers.company,
                customerEmail: customers.email,
                customerPhone: customers.phone,
                customerType: customers.type,
            })
            .from(quotations)
            .innerJoin(events, eq(quotations.eventId, events.id))
            .innerJoin(customers, eq(quotations.customerId, customers.id))
            .where(eq(quotations.id, id))
            .limit(1);

        if (!quote) {
            return NextResponse.json(
                { error: "Quotation not found." },
                { status: 404 },
            );
        }

        const lineItems = await db
            .select({
                id: quoteLineItems.id,
                quoteId: quoteLineItems.quoteId,
                inventoryId: quoteLineItems.inventoryId,
                description: quoteLineItems.description,
                qty: quoteLineItems.qty,
                unitPrice: quoteLineItems.unitPrice,
                total: quoteLineItems.total,
                inventoryName: inventory.name,
                inventoryCategory: inventory.category,
                inventoryUnit: inventory.unit,
            })
            .from(quoteLineItems)
            .leftJoin(inventory, eq(quoteLineItems.inventoryId, inventory.id))
            .where(eq(quoteLineItems.quoteId, id));

        return NextResponse.json({ ...quote, lineItems });
    } catch (err) {
        console.error("[GET /api/quotations/:id]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}

// ── PATCH /api/quotations/[id] ──────────────────────────────────────────────
// Update status only. Validates transitions: Draft→Sent→Accepted|Rejected
export async function PATCH(req: NextRequest, { params }: RouteContext) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const id = Number(params.id);
        if (!Number.isInteger(id) || id < 1) {
            return NextResponse.json({ error: "Invalid id." }, { status: 400 });
        }

        const [existing] = await db
            .select({ id: quotations.id, status: quotations.status })
            .from(quotations)
            .where(eq(quotations.id, id))
            .limit(1);

        if (!existing) {
            return NextResponse.json(
                { error: "Quotation not found." },
                { status: 404 },
            );
        }

        if (!isQuoteStatus(existing.status)) {
            return NextResponse.json(
                { error: `Current quotation status "${existing.status}" is invalid.` },
                { status: 400 },
            );
        }

        const body = await req.json();
        const nextStatus = body?.status;

        if (!isQuoteStatus(nextStatus)) {
            return NextResponse.json(
                { error: "A valid quotation status is required." },
                { status: 400 },
            );
        }

        if (!canTransitionQuoteStatus(existing.status, nextStatus)) {
            const allowed =
                QUOTE_STATUS_TRANSITIONS[existing.status].join(", ") ||
                "no further transitions";
            return NextResponse.json(
                {
                    error: `Invalid transition from ${existing.status} to ${nextStatus}. Allowed: ${allowed}.`,
                },
                { status: 400 },
            );
        }

        const [updated] = await db
            .update(quotations)
            .set({ status: nextStatus })
            .where(and(eq(quotations.id, id), eq(quotations.status, existing.status)))
            .returning();

        return NextResponse.json(updated);
    } catch (err) {
        console.error("[PATCH /api/quotations/:id]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}

// ── DELETE /api/quotations/[id] ─────────────────────────────────────────────
// Deletes quotation + cascading line items.
export async function DELETE(_req: NextRequest, { params }: RouteContext) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const id = Number(params.id);
        if (!Number.isInteger(id) || id < 1) {
            return NextResponse.json({ error: "Invalid id." }, { status: 400 });
        }

        const [existing] = await db
            .select({ id: quotations.id })
            .from(quotations)
            .where(eq(quotations.id, id))
            .limit(1);

        if (!existing) {
            return NextResponse.json(
                { error: "Quotation not found." },
                { status: 404 },
            );
        }

        // Cascade delete line items
        await db.delete(quoteLineItems).where(eq(quoteLineItems.quoteId, id));
        await db.delete(quotations).where(eq(quotations.id, id));

        return NextResponse.json({ success: true });
    } catch (err) {
        console.error("[DELETE /api/quotations/:id]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}
