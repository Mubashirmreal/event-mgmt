import { db } from "@/lib/db";
import { inventory } from "@/lib/db/schema";
import { desc } from "drizzle-orm";
import { InventoryClient } from "@/components/inventory/InventoryClient";

export const metadata = { title: "Inventory — Event Mgmt" };

export default async function InventoryPage() {
    const items = await db
        .select()
        .from(inventory)
        .orderBy(desc(inventory.createdAt));

    return <InventoryClient initialItems={items} />;
}
