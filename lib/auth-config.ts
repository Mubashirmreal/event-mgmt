/** Lightweight auth config — safe to import from Edge middleware. */
export function isAuthDisabled() {
    return process.env.DISABLE_AUTH === "true";
}
