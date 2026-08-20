"use client";

import {
    Document,
    Page,
    Text,
    View,
    StyleSheet,
    Font,
} from "@react-pdf/renderer";

// Register a default font (Helvetica is built-in to react-pdf)
Font.register({
    family: "Helvetica",
    fonts: [
        { src: "Helvetica" },
        { src: "Helvetica-Bold", fontWeight: "bold" },
    ],
});

const styles = StyleSheet.create({
    page: {
        padding: 40,
        fontSize: 10,
        fontFamily: "Helvetica",
        color: "#1a1a1a",
    },
    header: {
        marginBottom: 24,
    },
    title: {
        fontSize: 22,
        fontWeight: "bold",
        marginBottom: 4,
        color: "#111827",
    },
    subtitle: {
        fontSize: 10,
        color: "#6b7280",
    },
    section: {
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 11,
        fontWeight: "bold",
        marginBottom: 6,
        color: "#374151",
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
    row: {
        flexDirection: "row",
        marginBottom: 3,
    },
    label: {
        width: 80,
        fontSize: 9,
        color: "#6b7280",
    },
    value: {
        fontSize: 10,
        color: "#111827",
    },
    table: {
        marginTop: 8,
        marginBottom: 16,
    },
    tableHeader: {
        flexDirection: "row",
        backgroundColor: "#f3f4f6",
        paddingVertical: 6,
        paddingHorizontal: 8,
        fontSize: 9,
        fontWeight: "bold",
        color: "#374151",
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
    tableRow: {
        flexDirection: "row",
        paddingVertical: 6,
        paddingHorizontal: 8,
        borderBottomWidth: 1,
        borderBottomColor: "#f3f4f6",
        fontSize: 10,
    },
    colItem: { width: "30%" },
    colDesc: { width: "30%" },
    colQty: { width: "10%", textAlign: "right" },
    colPrice: { width: "15%", textAlign: "right" },
    colTotal: { width: "15%", textAlign: "right" },
    totals: {
        marginTop: 8,
        alignItems: "flex-end",
    },
    totalsRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        width: 200,
        marginBottom: 3,
        fontSize: 10,
    },
    totalsGrand: {
        flexDirection: "row",
        justifyContent: "space-between",
        width: 200,
        borderTopWidth: 1,
        borderTopColor: "#d1d5db",
        paddingTop: 6,
        marginTop: 4,
        fontSize: 12,
        fontWeight: "bold",
    },
    notes: {
        marginTop: 16,
        padding: 10,
        backgroundColor: "#f9fafb",
        borderRadius: 4,
    },
    notesText: {
        fontSize: 9,
        color: "#4b5563",
        lineHeight: 1.4,
    },
    footer: {
        marginTop: 30,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: "#e5e7eb",
        textAlign: "center",
        fontSize: 8,
        color: "#9ca3af",
    },
});

interface QuotePDFLineItem {
    description: string | null;
    qty: number;
    unitPrice: number | null;
    total: number | null;
}

interface QuotePDFData {
    id: number;
    status: string;
    subtotal: number | null;
    tax: number | null;
    total: number | null;
    notes: string | null;
    createdAt: Date | string;
    eventName: string;
    eventDate: string;
    eventVenue: string | null;
    eventType: string | null;
    customerName: string;
    customerCompany: string | null;
    customerEmail: string | null;
    customerPhone: string | null;
    lineItems: QuotePDFLineItem[];
}

function formatRupees(cents: number | null): string {
    if (cents == null) return "₹0.00";
    return `₹${(cents / 100).toFixed(2)}`;
}

function formatDate(d: Date | string): string {
    if (d instanceof Date) {
        return d.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    }
    return d;
}

interface QuotePDFProps {
    quote: QuotePDFData;
}

export function QuotePDF({ quote }: QuotePDFProps) {
    return (
        <Document>
            <Page size="A4" style={styles.page}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>Quotation</Text>
                    <Text style={styles.subtitle}>
                        Quote #{quote.id} · {quote.status} · Generated{" "}
                        {formatDate(quote.createdAt)}
                    </Text>
                </View>

                {/* Event Details */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Event Details</Text>
                    <View style={styles.row}>
                        <Text style={styles.label}>Event</Text>
                        <Text style={styles.value}>{quote.eventName}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Date</Text>
                        <Text style={styles.value}>{quote.eventDate}</Text>
                    </View>
                    {quote.eventVenue && (
                        <View style={styles.row}>
                            <Text style={styles.label}>Venue</Text>
                            <Text style={styles.value}>{quote.eventVenue}</Text>
                        </View>
                    )}
                    {quote.eventType && (
                        <View style={styles.row}>
                            <Text style={styles.label}>Type</Text>
                            <Text style={styles.value}>{quote.eventType}</Text>
                        </View>
                    )}
                </View>

                {/* Customer Details */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Customer</Text>
                    <View style={styles.row}>
                        <Text style={styles.label}>Name</Text>
                        <Text style={styles.value}>{quote.customerName}</Text>
                    </View>
                    {quote.customerCompany && (
                        <View style={styles.row}>
                            <Text style={styles.label}>Company</Text>
                            <Text style={styles.value}>
                                {quote.customerCompany}
                            </Text>
                        </View>
                    )}
                    {quote.customerEmail && (
                        <View style={styles.row}>
                            <Text style={styles.label}>Email</Text>
                            <Text style={styles.value}>
                                {quote.customerEmail}
                            </Text>
                        </View>
                    )}
                    {quote.customerPhone && (
                        <View style={styles.row}>
                            <Text style={styles.label}>Phone</Text>
                            <Text style={styles.value}>
                                {quote.customerPhone}
                            </Text>
                        </View>
                    )}
                </View>

                {/* Line Items Table */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Line Items</Text>
                    <View style={styles.table}>
                        {/* Header */}
                        <View style={styles.tableHeader}>
                            <Text style={styles.colItem}>Item</Text>
                            <Text style={styles.colDesc}>Description</Text>
                            <Text style={styles.colQty}>Qty</Text>
                            <Text style={styles.colPrice}>Unit Price</Text>
                            <Text style={styles.colTotal}>Total</Text>
                        </View>

                        {/* Rows */}
                        {quote.lineItems.map((item, idx) => (
                            <View key={idx} style={styles.tableRow}>
                                <Text style={styles.colItem}>
                                    {item.description ?? "—"}
                                </Text>
                                <Text style={styles.colDesc} />
                                <Text style={styles.colQty}>{item.qty}</Text>
                                <Text style={styles.colPrice}>
                                    {formatRupees(item.unitPrice)}
                                </Text>
                                <Text style={styles.colTotal}>
                                    {formatRupees(item.total)}
                                </Text>
                            </View>
                        ))}
                    </View>

                    {/* Totals */}
                    <View style={styles.totals}>
                        <View style={styles.totalsRow}>
                            <Text>Subtotal</Text>
                            <Text>{formatRupees(quote.subtotal)}</Text>
                        </View>
                        <View style={styles.totalsRow}>
                            <Text>Tax (10%)</Text>
                            <Text>{formatRupees(quote.tax)}</Text>
                        </View>
                        <View style={styles.totalsGrand}>
                            <Text>Total</Text>
                            <Text>{formatRupees(quote.total)}</Text>
                        </View>
                    </View>
                </View>

                {/* Notes */}
                {quote.notes && (
                    <View style={styles.notes}>
                        <Text style={styles.sectionTitle}>Notes</Text>
                        <Text style={styles.notesText}>{quote.notes}</Text>
                    </View>
                )}

                {/* Footer */}
                <View style={styles.footer}>
                    <Text>Thank you for your business.</Text>
                </View>
            </Page>
        </Document>
    );
}
