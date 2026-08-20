import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { allocations, events, inventory } from "@/lib/db/schema";

export async function getInventoryAvailabilityForDate(
    inventoryId: number,
    date: string,
) {
    const [item] = await db
        .select({ qty: inventory.qty })
        .from(inventory)
        .where(eq(inventory.id, inventoryId))
        .limit(1);

    if (!item) return null;

    const [result] = await db
        .select({
            allocated: sql<number>`COALESCE(SUM(${allocations.qtyAllocated}), 0)`,
        })
        .from(allocations)
        .innerJoin(events, eq(allocations.eventId, events.id))
        .where(
            and(
                eq(allocations.inventoryId, inventoryId),
                eq(events.date, date),
            ),
        );

    const allocated = Number(result?.allocated ?? 0);

    return {
        total: item.qty,
        allocated,
        available: Math.max(0, item.qty - allocated),
    };
}
