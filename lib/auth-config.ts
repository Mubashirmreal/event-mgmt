/** Lightweight auth config — safe to import from Edge middleware. */
export function isAuthDisabled() {
    // Demo mode is on by default. Set DISABLE_AUTH="false" to require login.
    return process.env.DISABLE_AUTH !== "false";
}
