import { publicBookingUrl } from "./api/bookings";

/**
 * Booking links for a business's social profiles. Each one carries
 * ?source=<app>, so bookings made through it show under that app in
 * Analytics ("By source") and in Customers ("First booked via").
 */
export interface SocialBioLink {
    key: "instagram" | "tiktok";
    label: string;
    url: string;
    /** Where to paste it in the app, in one line. */
    howTo: string;
}

export function socialBioLinks(slug: string): SocialBioLink[] {
    const base = publicBookingUrl(slug);
    return [
        {
            key: "instagram",
            label: "Instagram",
            url: `${base}?source=instagram`,
            howTo: "In Instagram: Edit profile → Links → Add external link. Paste it and name it “Book now”.",
        },
        {
            key: "tiktok",
            label: "TikTok",
            url: `${base}?source=tiktok`,
            howTo: "In TikTok: Edit profile → Links (or Website) → paste it. Needs a TikTok business account, or 1,000 followers on a personal one.",
        },
    ];
}

/** Friendly names for the ?source= values a booking can arrive with. */
export const BOOKING_SOURCE_LABELS: Record<string, string> = {
    direct: "Direct link",
    link: "Booking link",
    instagram: "Instagram",
    tiktok: "TikTok",
    facebook: "Facebook",
    whatsapp: "WhatsApp",
    google: "Google",
    telegram: "Telegram",
    sms: "SMS",
    email: "Email",
};

export function sourceLabel(value: string | null | undefined): string {
    if (!value) return "Not recorded";
    const known = BOOKING_SOURCE_LABELS[value.toLowerCase()];
    if (known) return known;
    const text = value.replace(/[_-]+/g, " ").trim();
    return text.charAt(0).toUpperCase() + text.slice(1);
}
