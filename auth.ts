import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import type { Session } from "next-auth";

export function isAuthDisabled() {
    return process.env.DISABLE_AUTH === "true";
}

const DEMO_SESSION: Session = {
    user: {
        id: "demo",
        name: "Demo User",
        email: "demo@example.com",
        role: "admin",
    },
    expires: new Date(Date.now() + 86400000 * 365).toISOString(),
};

const nextAuth = NextAuth({
    session: {
        strategy: "jwt",
    },
    pages: {
        signIn: "/login",
    },
    providers: [
        Credentials({
            name: "credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" },
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) return null;

                try {
                    const [user] = await db
                        .select()
                        .from(users)
                        .where(eq(users.email, credentials.email as string))
                        .limit(1);

                    if (!user || !user.password) return null;

                    const isValid = await bcrypt.compare(
                        credentials.password as string,
                        user.password,
                    );

                    if (!isValid) return null;

                    return {
                        id: String(user.id),
                        name: user.name,
                        email: user.email,
                        role: user.role as "admin" | "staff",
                    };
                } catch (error) {
                    console.error("[auth] authorize error:", error);
                    return null;
                }
            },
        }),
    ],
    callbacks: {
        jwt({ token, user }) {
            if (user) {
                token.id = user.id;
                token.role = (user as { role?: string }).role;
            }
            return token;
        },
        session({ session, token }) {
            if (token.id) session.user.id = token.id as string;
            if (token.role) {
                session.user.role = token.role as "admin" | "staff";
            }
            return session;
        },
    },
});

export const { handlers, signIn, signOut } = nextAuth;

const _auth = nextAuth.auth;

export async function auth(
    ...args: Parameters<typeof _auth>
): ReturnType<typeof _auth> {
    if (isAuthDisabled()) {
        return DEMO_SESSION as Awaited<ReturnType<typeof _auth>>;
    }
    return _auth(...args);
}
