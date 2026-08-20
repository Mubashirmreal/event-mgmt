import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getInventoryAvailabilityForDate } from "@/lib/allocations";

type RouteContext = { params: { id: string } };

// ── GET /api/inventory/[id]/availability?date=YYYY-MM-DD ───────────────────
// Returns { total, allocated, available } for the item on a given date.
// allocated = SUM(allocations.qtyAllocated) where events.date = :date
export async function GET(req: NextRequest, { params }: RouteContext) {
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

        const date = new URL(req.url).searchParams.get("date")?.trim();
        if (!date) {
            return NextResponse.json(
                { error: "Missing required query param: date (YYYY-MM-DD)." },
                { status: 400 },
            );
        }
        // Basic format guard
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return NextResponse.json(
                { error: "date must be in YYYY-MM-DD format." },
                { status: 400 },
            );
        }

        const availability = await getInventoryAvailabilityForDate(id, date);

        if (!availability) {
            return NextResponse.json(
                { error: "Item not found." },
                { status: 404 },
            );
        }

        return NextResponse.json({
            total: availability.total,
            allocated: availability.allocated,
            available: availability.available,
        });
    } catch (err) {
        console.error("[GET /api/inventory/:id/availability]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}
