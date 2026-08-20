import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

type Db = NeonHttpDatabase<typeof schema>;

let _db: Db | undefined;

function getDb(): Db {
    if (_db) return _db;

    const url = process.env.DATABASE_URL;
    if (!url) {
        throw new Error(
            "DATABASE_URL is not set. Add it to your environment variables.",
        );
    }

    _db = drizzle(neon(url), { schema });
    return _db;
}

/** Lazy DB client — avoids connecting at import time during build. */
export const db = new Proxy({} as Db, {
    get(_target, prop, receiver) {
        const instance = getDb();
        const value = Reflect.get(instance, prop, receiver);
        return typeof value === "function"
            ? (value as (...args: unknown[]) => unknown).bind(instance)
            : value;
    },
});
