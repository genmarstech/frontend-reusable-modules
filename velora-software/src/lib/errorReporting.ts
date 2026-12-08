/**
 * Sends errors people hit in the browser to Velora's own error log (admin console > Errors),
 * so nothing that goes wrong for an owner or a customer goes unseen.
 *
 * Reports: uncaught errors, unhandled promise rejections, page crashes caught by the
 * ErrorBoundary, and API calls that failed on the server (5xx), timed out or never reached it.
 * Ordinary "no" answers (a 400 for a bad form) are recorded by the server itself.
 */
import { API_URL } from "./api/axios";
import { APP_VERSION } from "./version";

type Kind = "error" | "rejection" | "render" | "api" | "network";

interface Report {
    kind: Kind;
    name?: string;
    message: string;
    stack?: string;
    component?: string;
    status?: number;
    api?: string;
}

const MAX_PER_PAGE_LOAD = 25;
const recent = new Map<string, number>();
let sent = 0;
let context: { business?: number; route?: string } = {};
let installed = false;

/** The dashboard says which business is open, so errors show up on that business in the console. */
export function setErrorContext(next: { business?: number; route?: string }) {
    context = { ...context, ...next };
}

function ignorable(message: string, stack = "") {
    return (
        /ResizeObserver loop|Script error\.?$|chrome-extension:|moz-extension:|safari-extension:/i.test(message + stack) ||
        // Someone closed the tab or lost signal mid-request: not a bug.
        /AbortError|The user aborted a request/i.test(message)
    );
}

export function reportError(report: Report) {
    try {
        if (!report.message || ignorable(report.message, report.stack)) return;
        const key = `${report.kind}|${report.message}|${report.api || ""}`;
        const now = Date.now();
        if ((recent.get(key) || 0) > now - 30_000) return;
        recent.set(key, now);
        if (++sent > MAX_PER_PAGE_LOAD) return;
        const body = JSON.stringify({
            ...report,
            message: report.message.slice(0, 2000),
            stack: report.stack?.slice(0, 15000),
            url: window.location.href,
            route: context.route || window.location.pathname,
            business: context.business,
            release: APP_VERSION,
            viewport: `${window.innerWidth}x${window.innerHeight}`,
        });
        void fetch(`${API_URL}ops/errors/report/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            keepalive: true,
            body,
        }).catch(() => undefined);
    } catch {
        /* Reporting must never cause an error of its own. */
    }
}

export function reportException(error: unknown, kind: Kind = "error", extra: Partial<Report> = {}) {
    if (error instanceof Error) {
        reportError({ kind, name: error.name, message: error.message, stack: error.stack, ...extra });
    } else {
        reportError({ kind, name: "Error", message: String(error), ...extra });
    }
}

export function installErrorReporting() {
    if (installed || typeof window === "undefined") return;
    installed = true;
    window.addEventListener("error", (event) => {
        // Failed <img>/<script> loads arrive here too, with no message.
        if (!event.message && !event.error) return;
        reportException(event.error || event.message, "error");
    });
    window.addEventListener("unhandledrejection", (event) => {
        const reason = event.reason as { isAxiosError?: boolean } | undefined;
        // Failed API calls are reported once, by the API client.
        if (reason && reason.isAxiosError) return;
        reportException(event.reason, "rejection");
    });
}
