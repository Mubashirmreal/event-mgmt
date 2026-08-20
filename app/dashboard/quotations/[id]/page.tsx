import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { QuoteDetailClient } from "./QuotationsDetailClient";

export const metadata = { title: "Quotation Detail — Event Mgmt" };

export default async function QuotationDetailPage({
    params,
}: {
    params: { id: string };
}) {
    const session = await auth();
    if (!session?.user) {
        redirect("/login");
    }

    const id = Number(params.id);
    if (!Number.isInteger(id) || id < 1) {
        redirect("/dashboard/quotations");
    }

    return <QuoteDetailClient quoteId={id} />;
}
