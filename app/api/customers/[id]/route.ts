import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { customers, events } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

type RouteContext = { params: { id: string } };

// ── GET /api/customers/[id] ─────────────────────────────────────────────────
// Returns one customer and their full event history.
export async function GET(
    _req: NextRequest,
    { params }: RouteContext,
) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const id = Number(params.id);
        if (!Number.isInteger(id) || id < 1) {
            return NextResponse.json({ error: "Invalid id." }, { status: 400 });
        }

        const [customer] = await db
            .select()
            .from(customers)
            .where(eq(customers.id, id))
            .limit(1);

        if (!customer) {
            return NextResponse.json(
                { error: "Customer not found." },
                { status: 404 },
            );
        }

        const linkedEvents = await db
            .select()
            .from(events)
            .where(eq(events.customerId, id));

        return NextResponse.json({ ...customer, events: linkedEvents });
    } catch (err) {
        console.error("[GET /api/customers/:id]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}

// ── PUT /api/customers/[id] ─────────────────────────────────────────────────
// Updates allowed customer fields. Partial update — only provided fields change.
export async function PUT(
    req: NextRequest,
    { params }: RouteContext,
) {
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
            .select({ id: customers.id })
            .from(customers)
            .where(eq(customers.id, id))
            .limit(1);

        if (!existing) {
            return NextResponse.json(
                { error: "Customer not found." },
                { status: 404 },
            );
        }

        const body = await req.json();
        const { name, email, company, phone, type, notes } = body;

        if (name !== undefined && !name?.trim()) {
            return NextResponse.json(
                { error: "Name cannot be empty." },
                { status: 400 },
            );
        }
        if (email !== undefined && !email?.trim()) {
            return NextResponse.json(
                { error: "Email cannot be empty." },
                { status: 400 },
            );
        }

        const patch: Record<string, string | null> = {};
        if (name !== undefined) patch.name = name.trim();
        if (email !== undefined) patch.email = email.trim();
        if (company !== undefined) patch.company = company?.trim() || null;
        if (phone !== undefined) patch.phone = phone?.trim() || null;
        if (type !== undefined) patch.type = type?.trim() || null;
        if (notes !== undefined) patch.notes = notes?.trim() || null;

        const [updated] = await db
            .update(customers)
            .set(patch)
            .where(eq(customers.id, id))
            .returning();

        return NextResponse.json(updated);
    } catch (err) {
        console.error("[PUT /api/customers/:id]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}

// ── DELETE /api/customers/[id] ──────────────────────────────────────────────
// Deletes a customer. Blocked if linked events exist.
export async function DELETE(
    _req: NextRequest,
    { params }: RouteContext,
) {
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
            .select({ id: customers.id })
            .from(customers)
            .where(eq(customers.id, id))
            .limit(1);

        if (!existing) {
            return NextResponse.json(
                { error: "Customer not found." },
                { status: 404 },
            );
        }

        // Guard: block deletion if linked events exist
        const [linked] = await db
            .select({ id: events.id })
            .from(events)
            .where(eq(events.customerId, id))
            .limit(1);

        if (linked) {
            return NextResponse.json(
                {
                    error:
                        "Cannot delete a customer with linked events. Remove all their events first.",
                },
                { status: 400 },
            );
        }

        await db.delete(customers).where(eq(customers.id, id));
        return NextResponse.json({ success: true });
    } catch (err) {
        console.error("[DELETE /api/customers/:id]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}
