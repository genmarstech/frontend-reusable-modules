/**
 * How owners reach the Velora team, and the tutorial videos on the Get help page (/help).
 *
 * The phone number is used for calls and WhatsApp. Change it here and every
 * "Get help" link (site, dashboard, help page) follows.
 */
export const SUPPORT = {
    /** As people in Kenya write it. */
    phoneDisplay: "0795 980 484",
    /** For tel: links and WhatsApp (international format, no +). */
    phoneIntl: "254795980484",
} as const;

export const supportTelHref = `tel:+${SUPPORT.phoneIntl}`;

/** Opens a WhatsApp chat with the Velora team, with a first line already typed. */
export function supportWhatsAppHref(message = "Hi Velora team, I need help with my account.") {
    return `https://wa.me/${SUPPORT.phoneIntl}?text=${encodeURIComponent(message)}`;
}

export type TutorialChapter = { at: number; label: string };

export type Tutorial = {
    id: string;
    title: string;
    summary: string;
    /** Length in seconds. */
    duration: number;
    /** Landscape version, files in public/videos (compressed, faststart). */
    wide: { src: string; poster: string };
    /** Portrait version for phones, if there is one. */
    tall?: { src: string; poster: string };
    chapters: TutorialChapter[];
    /** ISO date it was published, for search engines. */
    published: string;
};

/**
 * Tutorial videos, newest first. To add one: compress it to about 720p H.264 with
 * `-movflags +faststart` (see docs/VIDEOS.md), put it in public/videos and add it here.
 */
export const TUTORIALS: Tutorial[] = [
    {
        id: "tour",
        title: "Velora in 74 seconds",
        summary:
            "A quick tour: your own booking link, WhatsApp and email confirmations, deposits and payments, and your dashboard.",
        duration: 74,
        wide: { src: "/videos/velora-tour-16x9.mp4", poster: "/videos/velora-tour-16x9.jpg" },
        tall: { src: "/videos/velora-tour-9x16.mp4", poster: "/videos/velora-tour-9x16.jpg" },
        chapters: [
            { at: 0, label: "Why bookings in your DMs cost you" },
            { at: 11, label: "Meet Velora" },
            { at: 17, label: "Share your booking link" },
            { at: 29, label: "Confirmations and reminders" },
            { at: 40, label: "Deposits and payments" },
            { at: 49, label: "Your dashboard" },
            { at: 59, label: "Team, clients and rescheduling" },
            { at: 65, label: "Get your link today" },
        ],
        published: "2026-12-03",
    },
];

/** 74 -> "1:14" */
export function formatClock(seconds: number) {
    const s = Math.max(0, Math.floor(seconds));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** 74 -> "PT1M14S", the duration format search engines read. */
export function isoDuration(seconds: number) {
    const m = Math.floor(seconds / 60);
    const s = Math.round(seconds % 60);
    return `PT${m ? `${m}M` : ""}${s}S`;
}
