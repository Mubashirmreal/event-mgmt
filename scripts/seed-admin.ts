/**
 * Seed script — creates the initial admin user.
 *
 * Run with:
 *   npx tsx scripts/seed-admin.ts
 */

import "dotenv/config";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../lib/db/schema";
import { users } from "../lib/db/schema";

// Inline connection so DATABASE_URL is resolved after dotenv/config runs
const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql, { schema });


const ADMIN_EMAIL = "admin@example.com";
const ADMIN_PASSWORD = "admin123";

async function main() {
    // Check for existing user to prevent duplicate inserts
    const [existing] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, ADMIN_EMAIL))
        .limit(1);

    if (existing) {
        console.log(`ℹ️  Admin already exists (id=${existing.id}). Skipping.`);
        process.exit(0);
    }

    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);

    const [inserted] = await db
        .insert(users)
        .values({
            name: "Admin",
            email: ADMIN_EMAIL,
            password: passwordHash,
            role: "admin",
        })
        .returning({ id: users.id });

    console.log(`✅ Admin user created (id=${inserted.id})`);
    console.log(`   Email   : ${ADMIN_EMAIL}`);
    console.log(`   Password: ${ADMIN_PASSWORD}`);
    process.exit(0);
}

main().catch((err) => {
    console.error("❌ Seed failed:", err);
    process.exit(1);
});
