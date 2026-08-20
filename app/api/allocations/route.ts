import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { allocations, events, inventory } from "@/lib/db/schema";
import { getInventoryAvailabilityForDate } from "@/lib/allocations";

export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const body = await req.json();
        const { eventId, inventoryId, qtyAllocated, notes } = body;

        const parsedEventId = Number(eventId);
        if (!Number.isInteger(parsedEventId) || parsedEventId < 1) {
            return NextResponse.json(
                { error: "Valid eventId is required." },
                { status: 400 },
            );
        }

        const parsedInventoryId = Number(inventoryId);
        if (!Number.isInteger(parsedInventoryId) || parsedInventoryId < 1) {
            return NextResponse.json(
                { error: "Valid inventoryId is required." },
                { status: 400 },
            );
        }

        const parsedQtyAllocated = Number(qtyAllocated);
        if (!Number.isInteger(parsedQtyAllocated) || parsedQtyAllocated < 1) {
            return NextResponse.json(
                { error: "qtyAllocated must be a positive integer." },
                { status: 400 },
            );
        }

        const [event] = await db
            .select({ id: events.id, date: events.date })
            .from(events)
            .where(eq(events.id, parsedEventId))
            .limit(1);

        if (!event) {
            return NextResponse.json(
                { error: "Event not found." },
                { status: 404 },
            );
        }

        const [item] = await db
            .select({ id: inventory.id, name: inventory.name })
            .from(inventory)
            .where(eq(inventory.id, parsedInventoryId))
            .limit(1);

        if (!item) {
            return NextResponse.json(
                { error: "Inventory item not found." },
                { status: 404 },
            );
        }

        const availability = await getInventoryAvailabilityForDate(
            parsedInventoryId,
            event.date,
        );

        if (!availability) {
            return NextResponse.json(
                { error: "Inventory item not found." },
                { status: 404 },
            );
        }

        if (parsedQtyAllocated > availability.available) {
            return NextResponse.json(
                {
                    error: `Allocation conflict: requested ${parsedQtyAllocated}, but only ${availability.available} ${item.name ? `of "${item.name}" ` : ""}available on ${event.date}.`,
                },
                { status: 400 },
            );
        }

        const [created] = await db
            .insert(allocations)
            .values({
                eventId: parsedEventId,
                inventoryId: parsedInventoryId,
                qtyAllocated: parsedQtyAllocated,
                notes: notes?.trim() || null,
            })
            .returning();

        return NextResponse.json(created, { status: 201 });
    } catch (err) {
        console.error("[POST /api/allocations]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}
