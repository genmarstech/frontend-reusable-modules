import { SEO_BRAND, seoTitle } from "./seo";

/**
 * Brand and site settings in one place.
 *
 * The public address comes from VITE_SITE_URL at build time (default https://getvelora.co.ke).
 * Set it in `.env.local` or the hosting environment.
 */
export const SITE = {
    /** In the app the brand is "Velora"; in search and link previews it is "Velora Bookings" (see seo.ts). */
    name: "Velora",
    searchName: SEO_BRAND.name,
    tagline: "Bookings & appointments",
    description: SEO_BRAND.description,
    url: (import.meta.env.VITE_SITE_URL || "https://getvelora.co.ke").replace(/\/+$/, ""),
    /** Shown on the legal pages. Leave VITE_CONTACT_EMAIL unset until the mailbox exists. */
    contactEmail: (import.meta.env.VITE_CONTACT_EMAIL || "") as string,
} as const;

/** "Features · Velora Bookings". The home page passes nothing and gets the full title. */
export function pageTitle(title?: string): string {
    return seoTitle(title);
}
