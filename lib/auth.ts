// Re-export everything from the root auth.ts so existing imports from
// "@/lib/auth" continue to work.
export { handlers, auth, signIn, signOut } from "@/auth";
