import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { allocations, customers, events, inventory } from "@/lib/db/schema";
import {
    canTransitionEventStatus,
    EVENT_STATUS_TRANSITIONS,
    isEventStatus,
} from "@/lib/events";

type RouteContext = { params: { id: string } };

async function getEventById(id: number) {
    const [event] = await db
        .select({
            id: events.id,
            name: events.name,
            customerId: events.customerId,
            date: events.date,
            venue: events.venue,
            type: events.type,
            status: events.status,
            budget: events.budget,
            notes: events.notes,
            createdAt: events.createdAt,
            customer: {
                id: customers.id,
                name: customers.name,
                company: customers.company,
                email: customers.email,
                phone: customers.phone,
                type: customers.type,
            },
        })
        .from(events)
        .innerJoin(customers, eq(events.customerId, customers.id))
        .where(eq(events.id, id))
        .limit(1);

    return event;
}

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

        const event = await getEventById(id);

        if (!event) {
            return NextResponse.json(
                { error: "Event not found." },
                { status: 404 },
            );
        }

        const currentAllocations = await db
            .select({
                id: allocations.id,
                eventId: allocations.eventId,
                inventoryId: allocations.inventoryId,
                qtyAllocated: allocations.qtyAllocated,
                returned: allocations.returned,
                notes: allocations.notes,
                inventoryName: inventory.name,
                inventoryCategory: inventory.category,
                inventoryUnit: inventory.unit,
            })
            .from(allocations)
            .innerJoin(inventory, eq(allocations.inventoryId, inventory.id))
            .where(eq(allocations.eventId, id));

        return NextResponse.json({
            ...event,
            allocations: currentAllocations,
        });
    } catch (err) {
        console.error("[GET /api/events/:id]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}

export async function PUT(req: NextRequest, { params }: RouteContext) {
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
            .select({ id: events.id })
            .from(events)
            .where(eq(events.id, id))
            .limit(1);

        if (!existing) {
            return NextResponse.json(
                { error: "Event not found." },
                { status: 404 },
            );
        }

        const body = await req.json();
        const { name, customerId, date, venue, type, status, budget, notes } =
            body;

        if (name !== undefined && !name?.trim()) {
            return NextResponse.json(
                { error: "Name cannot be empty." },
                { status: 400 },
            );
        }

        if (date !== undefined && !date?.trim()) {
            return NextResponse.json(
                { error: "Date cannot be empty." },
                { status: 400 },
            );
        }

        if (status !== undefined && !isEventStatus(status)) {
            return NextResponse.json(
                { error: "Invalid status." },
                { status: 400 },
            );
        }

        if (customerId !== undefined) {
            const parsedCustomerId = Number(customerId);
            if (!Number.isInteger(parsedCustomerId) || parsedCustomerId < 1) {
                return NextResponse.json(
                    { error: "customerId must be a valid integer." },
                    { status: 400 },
                );
            }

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
        }

        const patch: Record<string, string | number | null> = {};

        if (name !== undefined) patch.name = name.trim();
        if (customerId !== undefined) patch.customerId = Number(customerId);
        if (date !== undefined) patch.date = date.trim();
        if (venue !== undefined) patch.venue = venue?.trim() || null;
        if (type !== undefined) patch.type = type?.trim() || null;
        if (status !== undefined) patch.status = status.trim();
        if (notes !== undefined) patch.notes = notes?.trim() || null;
        if (budget !== undefined) {
            if (budget === null || budget === "") {
                patch.budget = null;
            } else {
                const parsedBudget = Math.round(Number(budget));
                if (Number.isNaN(parsedBudget)) {
                    return NextResponse.json(
                        { error: "Budget must be a valid number." },
                        { status: 400 },
                    );
                }
                patch.budget = parsedBudget;
            }
        }

        const [updated] = await db
            .update(events)
            .set(patch)
            .where(eq(events.id, id))
            .returning();

        return NextResponse.json(updated);
    } catch (err) {
        console.error("[PUT /api/events/:id]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}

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
            .select({ id: events.id, status: events.status })
            .from(events)
            .where(eq(events.id, id))
            .limit(1);

        if (!existing) {
            return NextResponse.json(
                { error: "Event not found." },
                { status: 404 },
            );
        }

        if (!isEventStatus(existing.status)) {
            return NextResponse.json(
                { error: `Current event status "${existing.status}" is invalid.` },
                { status: 400 },
            );
        }

        const body = await req.json();
        const nextStatus = body?.status;

        if (!isEventStatus(nextStatus)) {
            return NextResponse.json(
                { error: "A valid status is required." },
                { status: 400 },
            );
        }

        if (!canTransitionEventStatus(existing.status, nextStatus)) {
            const allowedTransitions =
                EVENT_STATUS_TRANSITIONS[existing.status].join(", ") ||
                "no further transitions";

            return NextResponse.json(
                {
                    error: `Invalid status transition from ${existing.status} to ${nextStatus}. Allowed next statuses: ${allowedTransitions}.`,
                },
                { status: 400 },
            );
        }

        const [updated] = await db
            .update(events)
            .set({ status: nextStatus })
            .where(and(eq(events.id, id), eq(events.status, existing.status)))
            .returning();

        return NextResponse.json(updated);
    } catch (err) {
        console.error("[PATCH /api/events/:id]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}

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
            .select({ id: events.id, status: events.status })
            .from(events)
            .where(eq(events.id, id))
            .limit(1);

        if (!existing) {
            return NextResponse.json(
                { error: "Event not found." },
                { status: 404 },
            );
        }

        if (!["Enquiry", "Quoted"].includes(existing.status)) {
            return NextResponse.json(
                {
                    error:
                        "Only events in Enquiry or Quoted status can be deleted.",
                },
                { status: 400 },
            );
        }

        await db.delete(allocations).where(eq(allocations.eventId, id));
        await db.delete(events).where(eq(events.id, id));

        return NextResponse.json({ success: true });
    } catch (err) {
        console.error("[DELETE /api/events/:id]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}
