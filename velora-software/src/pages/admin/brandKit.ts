/**
 * Velora brand kit shown in the admin console (/admin/brand).
 *
 * The files live in public/brand-kit/ (plus the app icons in public/ and the compressed explainer videos in
 * public/videos/). They are static because everything here is public anyway once it is posted, and robots.txt
 * keeps /brand-kit/ out of search. Originals and the scripts that remake them are in the project files
 * (velora-social-profiles/, velora-social/, velora-whatsapp/, velora-video/).
 */

export type Asset = {
    label: string;
    file: string; // served path
    size: string; // pixels, or "Vector"
    use: string;
    download?: string; // file name for the download, when it differs from the served one
    dark?: boolean; // preview on deep green
    wide?: boolean; // banner: give it a full-width card
};

const K = "/brand-kit";

export const LOGOS: Asset[] = [
    { label: "Logo, ink", file: `${K}/logo/velora-logo-ink.png`, size: "883 × 272", use: "Mark + wordmark on light backgrounds. Transparent." },
    { label: "Logo, cream", file: `${K}/logo/velora-logo-cream.png`, size: "883 × 272", use: "For deep green or photo backgrounds. Transparent.", dark: true },
    { label: "Mark (vector)", file: "/favicon.svg", size: "Vector", use: "The leaf mark on its maroon tile. Scales to any size.", download: "velora-mark.svg" },
    { label: "Mark, large", file: `${K}/logo/velora-mark-1024.png`, size: "1024 × 1024", use: "Rounded tile with transparent corners, for print and slides." },
    { label: "Email logo", file: "/brand/email-logo.png", size: "264 × 64", use: "Top of every Velora email. The backend links to this file." },
    { label: "Link preview", file: "/og-image.png", size: "1200 × 630", use: "What WhatsApp, Facebook, X and LinkedIn show for getvelora.co.ke.", wide: true },
    { label: "App icon", file: "/icon-512.png", size: "512 × 512", use: "Android and installed app icon." },
    { label: "App icon, maskable", file: "/icon-maskable-512.png", size: "512 × 512", use: "Android adaptive icon with safe padding." },
    { label: "iPhone icon", file: "/apple-touch-icon.png", size: "180 × 180", use: "Home screen on iPhone (iOS rounds it)." },
    { label: "Favicon", file: "/favicon.ico", size: "16 / 32 / 48", use: "Browser tab, older browsers." },
];

export const COLOURS = [
    { name: "Cream", hex: "#fbf5ee", role: "Page background", light: true },
    { name: "Maroon", hex: "#8a1538", role: "Mark tile, buttons, accents, italic headline half" },
    { name: "Maroon, dark", hex: "#6e0f2c", role: "Button hover" },
    { name: "Deep green", hex: "#0f3d2e", role: "Headings, dark bands, footer" },
    { name: "Green", hex: "#0e6b3e", role: "Success: confirmed, paid, enabled" },
    { name: "Gold", hex: "#e0a030", role: "Bud in the mark, underline swoosh" },
    { name: "Pink", hex: "#f3b6c9", role: "Mark leaf, accents on dark", light: true },
    { name: "Blush", hex: "#f9e6eb", role: "Soft fills, active menu item", light: true },
    { name: "Ink", hex: "#1e1a17", role: "Body text" },
];

export const FONTS = [
    {
        name: "Playfair Display",
        use: "Headings and the wordmark. Second half of a headline in maroon italic.",
        sample: "Beautifully managed.",
        italic: "Effortlessly organised.",
        css: `font-family: "Playfair Display", serif;`,
        link: "https://fonts.google.com/specimen/Playfair+Display",
    },
    {
        name: "DM Sans",
        use: "Everything else: body text, buttons, labels, tables.",
        sample: "Clients book, pay a deposit by M-Pesa and get reminders.",
        css: `font-family: "DM Sans", sans-serif;`,
        link: "https://fonts.google.com/specimen/DM+Sans",
    },
];

const P = `${K}/profiles`;
const PROFILE = { label: "Profile picture", file: `${P}/velora-profile-1080.png`, size: "1080 × 1080", use: "Leaf mark sized for the circle crop." };

/** Which file goes where, from the profile kit's GUIDE.md. */
export const PLATFORMS: { name: string; assets: Asset[]; note: string }[] = [
    {
        name: "Instagram",
        assets: [{ ...PROFILE, download: "velora-instagram-profile-1080.png" }],
        note: "No banner. Link in bio: https://getvelora.co.ke (or the tracked link from a business's Settings).",
    },
    {
        name: "TikTok",
        assets: [{ ...PROFILE, download: "velora-tiktok-profile-1080.png" }],
        note: "No banner. Link in bio: https://getvelora.co.ke",
    },
    {
        name: "Facebook Page",
        assets: [
            { ...PROFILE, download: "velora-facebook-profile-1080.png" },
            { label: "Cover", file: `${P}/velora-facebook-cover-1640x856.png`, size: "1640 × 856", use: "Upload as it is.", wide: true },
        ],
        note: "Computers show the middle strip and phones show the full height with the sides trimmed. The words stay visible on both.",
    },
    {
        name: "X (Twitter)",
        assets: [
            { ...PROFILE, download: "velora-x-profile-1080.png" },
            { label: "Header", file: `${P}/velora-x-header-1500x500.png`, size: "1500 × 500", use: "Upload as it is.", wide: true },
        ],
        note: "X trims up to 60px from the top and bottom. Nothing important is there.",
    },
    {
        name: "LinkedIn company page",
        assets: [
            { label: "Square logo", file: `${P}/velora-linkedin-logo-400.png`, size: "400 × 400", use: "Company logo." },
            { label: "Cover", file: `${P}/velora-linkedin-cover-2256x382.png`, size: "2256 × 382", use: "1128 × 191 at double resolution.", wide: true },
        ],
        note: "LinkedIn scales the cover down by itself, so it stays sharp.",
    },
    {
        name: "YouTube",
        assets: [
            { label: "Profile picture", file: `${P}/velora-youtube-profile-800.png`, size: "800 × 800", use: "Channel picture." },
            { label: "Banner", file: `${P}/velora-youtube-banner-2560x1440.png`, size: "2560 × 1440", use: "TVs show it all.", wide: true },
        ],
        note: "Computers show only the middle band and phones the middle 1546 × 423, which holds all the words. YouTube's upload preview shows each crop.",
    },
    {
        name: "WhatsApp Business",
        assets: [
            { label: "Profile picture", file: `${P}/velora-whatsapp-business-profile-640.png`, size: "640 × 640", use: "Velora's own WhatsApp Business account." },
            { label: "Bot logo, green", file: `${K}/whatsapp/velora-whatsapp-green-640.png`, size: "640 × 640", use: "Meta Cloud API number (Velora Bookings app)." },
            { label: "Bot logo, cream", file: `${K}/whatsapp/velora-whatsapp-cream-640.png`, size: "640 × 640", use: "Light version of the bot logo." },
        ],
        note: "The booking bot's display name is set in Meta Business Manager, not here.",
    },
    {
        name: "Spare",
        assets: [{ label: "Profile picture, cream", file: `${P}/velora-profile-cream-1080.png`, size: "1080 × 1080", use: "For places with a dark background." }],
        note: "Use only where the green picture would disappear.",
    },
];

/** Social post kit. Captions come from /brand-kit/posts/captions.md, one "## Heading (getvelora.co.ke/<slug>)" per category. */
export const POST_CATEGORIES = [
    ["launch", "Launch"],
    ["salon", "Salons"],
    ["barber", "Barbershops"],
    ["nails", "Nail techs"],
    ["braids", "Braiders"],
    ["makeup", "Makeup artists"],
    ["lashes", "Lash techs"],
    ["spa", "Spas"],
    ["clinic", "Clinics"],
    ["tattoo", "Tattoo artists"],
    ["pro", "Freelance pros"],
] as const;
export type PostCategory = (typeof POST_CATEGORIES)[number][0];

export const postFiles = (cat: string) => ({
    square: { file: `${K}/posts/velora-${cat}-square.jpg`, thumb: `${K}/posts/thumb-${cat}-square.jpg`, size: "1080 × 1080" },
    story: { file: `${K}/posts/velora-${cat}-story.jpg`, thumb: `${K}/posts/thumb-${cat}-story.jpg`, size: "1080 × 1920" },
});

export const CAPTIONS_URL = `${K}/posts/captions.md`;

export type Caption = { platform: string; text: string };

/** Split captions.md into { slug: [{ platform, text }] }. The launch block has no slug in its heading. */
export function parseCaptions(md: string): Record<string, Caption[]> {
    const out: Record<string, Caption[]> = {};
    for (const block of md.split(/^## /m).slice(1)) {
        const [heading, ...rest] = block.split("\n");
        const slug = heading.match(/getvelora\.co\.ke\/([a-z-]+)/)?.[1] || (/launch/i.test(heading) ? "launch" : heading.trim().toLowerCase());
        const body = rest.join("\n");
        const parts = body.split(/^\*\*(.+?)\*\*\s*$/m);
        const caps: Caption[] = [];
        for (let i = 1; i < parts.length; i += 2) {
            const text = parts[i + 1].trim();
            if (text) caps.push({ platform: parts[i].trim(), text });
        }
        out[slug] = caps;
    }
    return out;
}

export const VIDEOS = [
    {
        label: "Explainer, 16:9",
        file: "/videos/velora-tour-16x9.mp4",
        poster: "/videos/velora-tour-16x9.jpg",
        size: "1280 × 720 · 74 s · 3.4 MB",
        use: "YouTube, Facebook, LinkedIn, the website and presentations.",
        download: "velora-explainer-16x9.mp4",
    },
    {
        label: "Explainer, Reels 9:16",
        file: "/videos/velora-tour-9x16.mp4",
        poster: "/videos/velora-tour-9x16.jpg",
        size: "720 × 1280 · 74 s · 3.7 MB",
        use: "Instagram Reels, TikTok, YouTube Shorts and WhatsApp Status.",
        download: "velora-explainer-reels-9x16.mp4",
        tall: true,
    },
];

export const VOICE = [
    "Warm, plain and sure of itself, like a good receptionist.",
    "In search, previews and structured data we are “Velora Bookings”. The logo stays “velora.”",
    "British spelling, as used in Kenya: organised, cancelled, colour. Prices in KES.",
    "Kenyan names in examples (Wanjiru, Amina, Njeri). WhatsApp first.",
    "Only promise what the product does today.",
    "Stock photos are Pexels-licensed: never caption them as real Velora customers.",
    "Credit Genmars Tech (parent company) in footers.",
];
