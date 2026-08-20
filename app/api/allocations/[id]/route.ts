import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { allocations } from "@/lib/db/schema";

type RouteContext = { params: { id: string } };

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
            .select()
            .from(allocations)
            .where(eq(allocations.id, id))
            .limit(1);

        if (!existing) {
            return NextResponse.json(
                { error: "Allocation not found." },
                { status: 404 },
            );
        }

        const body = await req.json();
        const { returned, notes } = body;

        const patch: Record<string, number | string | null> = {};

        if (returned !== undefined) {
            const parsedReturned = Number(returned);
            if (!Number.isInteger(parsedReturned) || parsedReturned < 0) {
                return NextResponse.json(
                    { error: "returned must be a non-negative integer." },
                    { status: 400 },
                );
            }

            if (parsedReturned > existing.qtyAllocated) {
                return NextResponse.json(
                    {
                        error:
                            "returned cannot exceed the originally allocated quantity.",
                    },
                    { status: 400 },
                );
            }

            patch.returned = parsedReturned;
        }

        if (notes !== undefined) {
            patch.notes = notes?.trim() || null;
        }

        const [updated] = await db
            .update(allocations)
            .set(patch)
            .where(eq(allocations.id, id))
            .returning();

        return NextResponse.json(updated);
    } catch (err) {
        console.error("[PUT /api/allocations/:id]", err);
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
            .select({ id: allocations.id })
            .from(allocations)
            .where(eq(allocations.id, id))
            .limit(1);

        if (!existing) {
            return NextResponse.json(
                { error: "Allocation not found." },
                { status: 404 },
            );
        }

        await db.delete(allocations).where(eq(allocations.id, id));

        return NextResponse.json({ success: true });
    } catch (err) {
        console.error("[DELETE /api/allocations/:id]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}
