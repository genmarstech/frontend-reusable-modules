import backendClient, { API_URL } from "./axios";
import type { CustomerSession } from "../../types/customers";

// Sign in with Google. The browser goes to the API's start/ address (a full page
// load, not a request from here): Google sends it back to the API, which signs
// the person in on its own session cookie and then returns them to `next`.
// Whether to offer the button is the server's answer (`google_sign_in` on
// idn/api/auth/me/ and cu/session/), so it cannot disagree with the server.

export function googleStartUrl(params: { as: "owner" | "customer"; business?: string; next?: string }): string {
    const query = new URLSearchParams();
    query.set("as", params.as);
    if (params.business) query.set("business", params.business);
    if (params.next) query.set("next", params.next);
    return `${API_URL.replace(/\/?$/, "/")}idn/api/auth/google/start/?${query}`;
}

const ERRORS: Record<string, string> = {
    cancelled: "Google sign-in was cancelled.",
    expired: "That Google sign-in took too long or was opened in another tab. Please try again.",
    unverified: "Google hasn't verified that email address yet, so we can't use it to sign you in.",
    inactive: "This account has been switched off. Contact Velora if you think that's a mistake.",
    failed: "We couldn't sign you in with Google. Please try again.",
};

/** The message for `?google_error=<code>` in the address bar, or "" when there is none. */
export function googleErrorMessage(code: string | null): string {
    if (!code) return "";
    return ERRORS[code] || ERRORS.failed;
}

/** Remove `google` and `google_error` from the address bar once they have been read. */
export function clearGoogleParams(): void {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("google") && !url.searchParams.has("google_error")) return;
    url.searchParams.delete("google");
    url.searchParams.delete("google_error");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
}

/** A first-time Google customer gives the details Google does not have: their name and WhatsApp number. */
export const finishGoogleSignIn = async (payload: { business: string; phone_number: string; full_name?: string }) =>
    (await backendClient.post<CustomerSession>("cu/google/finish/", payload)).data;
