/** "30 November 2026" for a release date (YYYY-MM-DD), without time-zone surprises. */
export function formatReleaseDate(isoDate: string): string {
    const [y, m, d] = isoDate.split("-").map(Number);
    if (!y || !m || !d) return isoDate;
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
    });
}

export const KIND_LABELS: Record<string, string> = {
    major: "Major update",
    minor: "New features",
    patch: "Fixes and polish",
};
