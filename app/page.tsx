import { redirect } from "next/navigation";

// Root / is protected by middleware and redirects unauthenticated users to /login.
// Authenticated users hitting / are redirected here to /dashboard.
export default function RootPage() {
    redirect("/dashboard");
}
