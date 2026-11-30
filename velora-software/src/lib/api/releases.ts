import backendClient from "./axios";
import type { EmailPreferences, ReleaseList } from "../../types/releases";

// ------------------------------------------------------------------
// Versions and release notes (backend app "releases", docs/RELEASES.md)
// ------------------------------------------------------------------

/** Every release, newest first, for the public What's new page. */
export const getReleases = async (): Promise<ReleaseList> => (await backendClient.get<ReleaseList>("releases/")).data;

/** Major releases this owner has not seen yet, newest first. */
export const getWhatsNew = async (): Promise<ReleaseList> =>
    (await backendClient.get<ReleaseList>("releases/whats-new/")).data;

/** The owner has read the notes up to this version. */
export const markWhatsNewSeen = async (version: string): Promise<void> => {
    await backendClient.post("releases/whats-new/", { version });
};

/** The new owner has finished or closed the welcome tour. */
export const markWelcomed = async (): Promise<void> => {
    await backendClient.post("releases/whats-new/", { welcomed: true });
};

const prefsUrl = (token: string) => `releases/email-preferences/${encodeURIComponent(token)}/`;

export const getEmailPreferences = async (token: string): Promise<EmailPreferences> =>
    (await backendClient.get<EmailPreferences>(prefsUrl(token))).data;

export const setEmailPreferences = async (token: string, subscribed: boolean): Promise<EmailPreferences> =>
    (await backendClient.post<EmailPreferences>(prefsUrl(token), { subscribed })).data;
