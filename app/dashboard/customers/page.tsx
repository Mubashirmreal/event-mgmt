import { db } from "@/lib/db";
import { customers } from "@/lib/db/schema";
import { desc } from "drizzle-orm";
import { CustomersClient } from "@/components/customers/CustomersClient";

export const metadata = { title: "Customers — Event Mgmt" };

export default async function CustomersPage() {
    const allCustomers = await db
        .select()
        .from(customers)
        .orderBy(desc(customers.createdAt));

    return <CustomersClient initialCustomers={allCustomers} />;
}
