import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { customers } from "@/lib/db/schema";
import { desc, ilike } from "drizzle-orm";

// ── GET /api/customers ──────────────────────────────────────────────────────
// Returns all customers. Supports optional ?search= param (name ILIKE).
export async function GET(req: NextRequest) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const search = new URL(req.url).searchParams.get("search")?.trim();

        const rows = search
            ? await db
                .select()
                .from(customers)
                .where(ilike(customers.name, `%${search}%`))
                .orderBy(desc(customers.createdAt))
            : await db
                .select()
                .from(customers)
                .orderBy(desc(customers.createdAt));

        return NextResponse.json(rows);
    } catch (err) {
        console.error("[GET /api/customers]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}

// ── POST /api/customers ─────────────────────────────────────────────────────
// Creates a new customer. Required: name, email.
export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const body = await req.json();
        const { name, email, company, phone, type, notes } = body;

        if (!name?.trim()) {
            return NextResponse.json(
                { error: "Name is required." },
                { status: 400 },
            );
        }
        if (!email?.trim()) {
            return NextResponse.json(
                { error: "Email is required." },
                { status: 400 },
            );
        }

        const [created] = await db
            .insert(customers)
            .values({
                name: name.trim(),
                email: email.trim(),
                company: company?.trim() || null,
                phone: phone?.trim() || null,
                type: type?.trim() || null,
                notes: notes?.trim() || null,
            })
            .returning();

        return NextResponse.json(created, { status: 201 });
    } catch (err) {
        console.error("[POST /api/customers]", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 },
        );
    }
}
