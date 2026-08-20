import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { inventory } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

type RouteContext = { params: { id: string } };

// ── PUT /api/inventory/[id] ─────────────────────────────────────────────────
// Partial update of an inventory item. dailyRate accepted in cents.
export async function PUT(req: NextRequest, { params }: RouteContext) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const id = Number(params.id);
        if (!Number.isInteger(id) || id < 1) {
            return NextResponse.json(
                { error: "Invalid id." },
                { status: 400 },
            );
        }

        const [existing] = await db
            .select({ id: inventory.id })
            .from(inventory)
            .where(eq(inventory.id, id))
            .limit(1);

        if (!existing) {
            return NextResponse.json(
                { error: "Item not found." },
                { status: 404 },
            );
        }

        const body = await req.json();
        const { name, category, qty, unit, dailyRate, condition, notes } =
            body;

        if (name !== undefined && !name?.trim()) {
            return NextResponse.json(
                { error: "Name cannot be empty." },
                { status: 400 },
            );
        }

        if (qty !== undefined) {
            const parsedQty = Number(qty);
            if (!Number.isInteger(parsedQty) || parsedQty < 0) {
                return NextResponse.json(
                    { error: "Qty must be a non-negative integer." },
                    { status: 400 },
                );
            }
        }

        const patch: Record<string, string | number | null> = {};
        if (name !== undefined) patch.name = name.trim();
        if (category !== undefined) patch.category = category?.trim() || null;
        if (qty !== undefined) patch.qty = Number(qty);
        if (unit !== undefined) patch.unit = unit?.trim() || null;
        if (dailyRate !== undefined)
            patch.dailyRate =
                dailyRate !== null && dailyRate !== ""
                    ? Math.round(Number(dailyRate))
                    : null;
        if (condition !== undefined)
            patch.condition = condition?.trim() || null;
        if (notes !== undefined) patch.notes = notes?.trim() || null;

        const [updated] = await db
            .update(inventory)
            .set(patch)
            .where(eq(inventory.id, id))
            .returning();

        return NextResponse.json(updated);
    } catch (err) {
        console.error("[PUT /api/inventory/:id]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}
