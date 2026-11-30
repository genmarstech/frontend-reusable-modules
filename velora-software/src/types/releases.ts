export interface ReleaseHighlight {
    title: string;
    body: string;
    /** Dashboard page to open, e.g. "plan" opens /dashboard/<business>/plan. */
    page: string;
    action: string;
}

export interface Release {
    version: string;
    date: string;
    kind: "major" | "minor" | "patch";
    title: string;
    summary: string;
    highlights: ReleaseHighlight[];
}

export interface ReleaseList {
    version: string;
    releases: Release[];
}

export interface EmailPreferences {
    email: string;
    subscribed: boolean;
}
