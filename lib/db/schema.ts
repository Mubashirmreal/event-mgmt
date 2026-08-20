import {
    pgTable,
    serial,
    varchar,
    text,
    integer,
    timestamp,
} from "drizzle-orm/pg-core";

// ──────────────────────────────────────────────
// users
// ──────────────────────────────────────────────
export const users = pgTable("users", {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 200 }).notNull(),
    email: varchar("email", { length: 200 }).notNull().unique(),
    password: text("password").notNull(), // bcrypt hash
    role: varchar("role", { length: 20 }).notNull().default("staff"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ──────────────────────────────────────────────
// customers
// ──────────────────────────────────────────────
export const customers = pgTable("customers", {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 200 }).notNull(),
    company: varchar("company", { length: 200 }),
    email: varchar("email", { length: 200 }).notNull().unique(),
    phone: varchar("phone", { length: 50 }),
    type: varchar("type", { length: 50 }),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ──────────────────────────────────────────────
// events
// ──────────────────────────────────────────────
export const events = pgTable("events", {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 300 }).notNull(),
    customerId: integer("customer_id")
        .notNull()
        .references(() => customers.id),
    date: varchar("date", { length: 20 }).notNull(),
    venue: varchar("venue", { length: 300 }),
    type: varchar("type", { length: 100 }),
    status: varchar("status", { length: 50 }).notNull().default("Enquiry"),
    budget: integer("budget"), // stored in cents
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ──────────────────────────────────────────────
// inventory
// ──────────────────────────────────────────────
export const inventory = pgTable("inventory", {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 300 }).notNull(),
    category: varchar("category", { length: 100 }),
    qty: integer("qty").notNull().default(0),
    unit: varchar("unit", { length: 50 }),
    dailyRate: integer("daily_rate"), // stored in cents
    condition: varchar("condition", { length: 50 }),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ──────────────────────────────────────────────
// allocations
// ──────────────────────────────────────────────
export const allocations = pgTable("allocations", {
    id: serial("id").primaryKey(),
    eventId: integer("event_id")
        .notNull()
        .references(() => events.id),
    inventoryId: integer("inventory_id")
        .notNull()
        .references(() => inventory.id),
    qtyAllocated: integer("qty_allocated").notNull(),
    returned: integer("returned").notNull().default(0),
    notes: text("notes"),
});

// ──────────────────────────────────────────────
// quotations
// ──────────────────────────────────────────────
export const quotations = pgTable("quotations", {
    id: serial("id").primaryKey(),
    eventId: integer("event_id")
        .notNull()
        .references(() => events.id),
    customerId: integer("customer_id")
        .notNull()
        .references(() => customers.id),
    status: varchar("status", { length: 50 }).notNull().default("Draft"),
    subtotal: integer("subtotal"), // cents
    tax: integer("tax"),           // cents
    total: integer("total"),       // cents
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ──────────────────────────────────────────────
// quoteLineItems
// ──────────────────────────────────────────────
export const quoteLineItems = pgTable("quote_line_items", {
    id: serial("id").primaryKey(),
    quoteId: integer("quote_id")
        .notNull()
        .references(() => quotations.id),
    inventoryId: integer("inventory_id")
        .references(() => inventory.id), // nullable for free-form descriptions
    description: varchar("description", { length: 300 }),
    qty: integer("qty").notNull(),
    unitPrice: integer("unit_price"), // cents
    total: integer("total"),          // cents
});
