import { isAuthDisabled } from "@/lib/auth-config";
import { NextRequest, NextResponse } from "next/server";

export default function middleware(req: NextRequest) {
    if (isAuthDisabled()) {
        if (req.nextUrl.pathname === "/login") {
            return NextResponse.redirect(new URL("/dashboard", req.nextUrl));
        }
        return NextResponse.next();
    }

    // When auth is enabled, dashboard layout and API routes enforce sessions.
    return NextResponse.next();
}

export const config = {
    matcher: [
        "/((?!api|_next/static|_next/image|favicon.ico).*)",
    ],
};
