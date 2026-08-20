import { auth, isAuthDisabled } from "@/auth";
import { NextRequest, NextResponse } from "next/server";

const protectedMiddleware = auth((req) => {
    const { nextUrl, auth: session } = req;
    const isLoggedIn = !!session?.user;

    const isLoginPage = nextUrl.pathname === "/login";
    const isPublicRoute = isLoginPage;

    if (isLoggedIn && isLoginPage) {
        return NextResponse.redirect(new URL("/dashboard", nextUrl));
    }

    if (!isLoggedIn && !isPublicRoute) {
        return NextResponse.redirect(new URL("/login", nextUrl));
    }

    return NextResponse.next();
});

export default function middleware(req: NextRequest) {
    if (isAuthDisabled()) {
        if (req.nextUrl.pathname === "/login") {
            return NextResponse.redirect(new URL("/dashboard", req.nextUrl));
        }
        return NextResponse.next();
    }

    return protectedMiddleware(req);
}

export const config = {
    matcher: [
        "/((?!api|_next/static|_next/image|favicon.ico).*)",
    ],
};
