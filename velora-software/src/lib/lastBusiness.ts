/**
 * The business this owner opened last on this device. "Select a business"
 * marks it as the default and lists it first. Storage can be unavailable
 * (private windows, blocked site data), so every access is guarded.
 */
const KEY = "velora.lastBusiness";

export function getLastBusiness(): string | null {
    try {
        return localStorage.getItem(KEY);
    } catch {
        return null;
    }
}

export function rememberLastBusiness(slug: string | null | undefined): void {
    if (!slug) return;
    try {
        localStorage.setItem(KEY, slug);
    } catch {
        /* Nothing to do: the picker just falls back to the first business. */
    }
}
