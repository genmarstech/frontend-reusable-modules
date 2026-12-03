import { claimEarlyAccess } from "./api/billing";
import type { BillingSummary } from "../types/billing";
import { formatDate } from "./plans";

/**
 * The early access link someone opened (/early-access/<code>), kept until they have an
 * account to use it on. It lives in localStorage because sign-up can go through Google
 * (a full page round trip) and existing owners may log in instead of signing up.
 */
const KEY = "velora.earlyAccess";
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export function rememberEarlyAccess(code: string) {
    try {
        localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() }));
    } catch {
        // Storage blocked: the page asks them to open the link again after signing up.
    }
}

export function pendingEarlyAccess(): string | null {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY) || "null");
        if (!saved || typeof saved.code !== "string" || Date.now() - Number(saved.at) > MAX_AGE_MS) return null;
        return saved.code;
    } catch {
        return null;
    }
}

export function forgetEarlyAccess() {
    try {
        localStorage.removeItem(KEY);
    } catch {
        // Nothing to clear.
    }
}

/**
 * Use a remembered link for the signed-in owner. Returns their billing when it worked,
 * null when there was nothing to use or the link no longer works (it is then
 * forgotten; they carry on to the plan page). A network error keeps the link for the
 * next try.
 */
export async function claimPendingEarlyAccess(): Promise<BillingSummary | null> {
    const code = pendingEarlyAccess();
    if (!code) return null;
    try {
        const billing = await claimEarlyAccess(code);
        forgetEarlyAccess();
        return billing;
    } catch (err) {
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status && status >= 400 && status < 500 && status !== 429) forgetEarlyAccess();
        return null;
    }
}

/** "Free with no end date" / "Free until 3 March 2027", for the label's tooltip and Plan & billing. */
export function earlyAccessEnds(billing: BillingSummary | null): string {
    if (!billing?.early_access_until) return "Every feature, nothing to pay, with no end date.";
    return `Every feature, nothing to pay, until ${formatDate(billing.early_access_until)}.`;
}
