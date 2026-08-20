import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { inventory } from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";

// ── GET /api/inventory ──────────────────────────────────────────────────────
// Returns all inventory items. Supports optional ?category= filter.
export async function GET(req: NextRequest) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const category = new URL(req.url).searchParams
            .get("category")
            ?.trim();

        const rows = category
            ? await db
                .select()
                .from(inventory)
                .where(eq(inventory.category, category))
                .orderBy(desc(inventory.createdAt))
            : await db
                .select()
                .from(inventory)
                .orderBy(desc(inventory.createdAt));

        return NextResponse.json(rows);
    } catch (err) {
        console.error("[GET /api/inventory]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}

// ── POST /api/inventory ─────────────────────────────────────────────────────
// Creates a new inventory item. Required: name, qty.
// dailyRate accepted in cents.
export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const body = await req.json();
        const { name, category, qty, unit, dailyRate, condition, notes } =
            body;

        if (!name?.trim()) {
            return NextResponse.json(
                { error: "Name is required." },
                { status: 400 },
            );
        }

        const parsedQty = Number(qty);
        if (!Number.isInteger(parsedQty) || parsedQty < 0) {
            return NextResponse.json(
                { error: "Qty must be a non-negative integer." },
                { status: 400 },
            );
        }

        const parsedRate =
            dailyRate !== undefined && dailyRate !== null && dailyRate !== ""
                ? Math.round(Number(dailyRate))
                : null;

        const [created] = await db
            .insert(inventory)
            .values({
                name: name.trim(),
                category: category?.trim() || null,
                qty: parsedQty,
                unit: unit?.trim() || null,
                dailyRate: parsedRate,
                condition: condition?.trim() || null,
                notes: notes?.trim() || null,
            })
            .returning();

        return NextResponse.json(created, { status: 201 });
    } catch (err) {
        console.error("[POST /api/inventory]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}
