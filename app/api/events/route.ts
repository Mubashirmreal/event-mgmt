import { NextRequest, NextResponse } from "next/server";
import { desc, eq, and } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { customers, events } from "@/lib/db/schema";
import { isEventStatus } from "@/lib/events";

export async function GET(req: NextRequest) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const searchParams = new URL(req.url).searchParams;
        const status = searchParams.get("status")?.trim();
        const date = searchParams.get("date")?.trim();

        const filters = [];
        if (status) filters.push(eq(events.status, status));
        if (date) filters.push(eq(events.date, date));

        const rows = await db
            .select({
                id: events.id,
                name: events.name,
                customerId: events.customerId,
                customerName: customers.name,
                date: events.date,
                venue: events.venue,
                type: events.type,
                status: events.status,
                budget: events.budget,
                notes: events.notes,
                createdAt: events.createdAt,
            })
            .from(events)
            .innerJoin(customers, eq(events.customerId, customers.id))
            .where(filters.length ? and(...filters) : undefined)
            .orderBy(desc(events.createdAt));

        return NextResponse.json(rows);
    } catch (err) {
        console.error("[GET /api/events]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}

export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const body = await req.json();
        const { name, customerId, date, venue, type, status, budget, notes } =
            body;

        if (!name?.trim()) {
            return NextResponse.json(
                { error: "Name is required." },
                { status: 400 },
            );
        }

        if (!date?.trim()) {
            return NextResponse.json(
                { error: "Date is required." },
                { status: 400 },
            );
        }

        const parsedCustomerId = Number(customerId);
        if (!Number.isInteger(parsedCustomerId) || parsedCustomerId < 1) {
            return NextResponse.json(
                { error: "Valid customerId is required." },
                { status: 400 },
            );
        }

        if (status !== undefined && !isEventStatus(status)) {
            return NextResponse.json(
                { error: "Invalid status." },
                { status: 400 },
            );
        }

        const parsedBudget =
            budget !== undefined && budget !== null && budget !== ""
                ? Math.round(Number(budget))
                : null;

        if (parsedBudget !== null && Number.isNaN(parsedBudget)) {
            return NextResponse.json(
                { error: "Budget must be a valid number." },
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

        const [created] = await db
            .insert(events)
            .values({
                name: name.trim(),
                customerId: parsedCustomerId,
                date: date.trim(),
                venue: venue?.trim() || null,
                type: type?.trim() || null,
                status: isEventStatus(status) ? status : "Enquiry",
                budget: parsedBudget,
                notes: notes?.trim() || null,
            })
            .returning();

        return NextResponse.json(created, { status: 201 });
    } catch (err) {
        console.error("[POST /api/events]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}
