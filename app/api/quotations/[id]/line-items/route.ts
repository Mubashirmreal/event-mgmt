import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { quotations, quoteLineItems } from "@/lib/db/schema";

type RouteContext = { params: { id: string } };

// ── PUT /api/quotations/[id]/line-items ─────────────────────────────────────
// Replaces ALL line items for a quotation and recalculates subtotal/tax/total.
// Body: { lineItems: [{inventoryId?, description, qty, unitPrice}] }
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

        const [quote] = await db
            .select({ id: quotations.id })
            .from(quotations)
            .where(eq(quotations.id, id))
            .limit(1);

        if (!quote) {
            return NextResponse.json(
                { error: "Quotation not found." },
                { status: 404 },
            );
        }

        const body = await req.json();
        const { lineItems } = body;

        if (!Array.isArray(lineItems) || lineItems.length === 0) {
            return NextResponse.json(
                { error: "At least one line item is required." },
                { status: 400 },
            );
        }

        // Parse and validate line items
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

            const inventoryId =
                item.inventoryId !== undefined &&
                item.inventoryId !== null &&
                item.inventoryId !== ""
                    ? Number(item.inventoryId)
                    : null;

            parsedLineItems.push({
                inventoryId,
                description: item.description?.trim() || null,
                qty,
                unitPrice: Math.round(unitPrice),
                total: totalCents,
            });
        }

        const taxCents = Math.round(subtotalCents * 0.1);
        const totalCents = subtotalCents + taxCents;

        // Delete existing line items
        await db.delete(quoteLineItems).where(eq(quoteLineItems.quoteId, id));

        // Insert new line items
        const inserted = await db
            .insert(quoteLineItems)
            .values(
                parsedLineItems.map((item) => ({
                    quoteId: id,
                    inventoryId: item.inventoryId,
                    description: item.description,
                    qty: item.qty,
                    unitPrice: item.unitPrice,
                    total: item.total,
                })),
            )
            .returning();

        // Update quotation totals
        const [updated] = await db
            .update(quotations)
            .set({
                subtotal: subtotalCents,
                tax: taxCents,
                total: totalCents,
            })
            .where(eq(quotations.id, id))
            .returning();

        return NextResponse.json({ ...updated, lineItems: inserted });
    } catch (err) {
        console.error("[PUT /api/quotations/:id/line-items]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}
