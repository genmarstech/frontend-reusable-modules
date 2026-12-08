import { artThemeFor } from "./artTheme.ts";

/**
 * The page link-preview bots (WhatsApp, Instagram, Facebook, X, Telegram) and search crawlers get
 * for a booking link, built by middleware.ts. It carries the business's own name, description and
 * picture, so a shared /book/<slug> link previews as that business, never as Velora or another one.
 * Kept free of browser and Vite code so the middleware can use it.
 */

export interface PreviewBusiness {
    slug: string;
    business_name: string;
    business_description?: string | null;
    business_category: string;
    business_category_label?: string;
    business_logo: string | null;
    services?: { service_name: string; service_description: string | null; price: string }[];
    work?: { image: string; width: number; height: number; caption: string }[];
}

const esc = (text: string) =>
    text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

/** The same photo the booking page shows at the top, by business type, as a 1200x630 JPEG. */
const CATEGORY_IMAGE: Record<string, string> = {
    spa: "spa",
    salon: "spa",
    beauty: "spa",
    clinic: "clinic",
    barber: "barber",
};

function absolute(url: string, siteUrl: string) {
    return /^https?:\/\//.test(url) ? url : `${siteUrl}${url.startsWith("/") ? "" : "/"}${url}`;
}

/** One line under the name in the preview: the business's own words, else what they offer. */
export function previewDescription(business: PreviewBusiness): string {
    const own = (business.business_description || "").replace(/\s+/g, " ").trim();
    if (own) return own.length > 200 ? `${own.slice(0, 197).replace(/\s+\S*$/, "")}...` : own;
    const names = (business.services || []).map((s) => s.service_name.trim()).filter(Boolean);
    const offer = names.length
        ? `${names.slice(0, 3).join(", ")}${names.length > 3 ? " and more" : ""}. `
        : "";
    return `${offer}Book your appointment at ${business.business_name} online: pick a service and a time that suits you.`;
}

/** The preview picture: the business's first "Our work" photo, else its logo, else its category photo. */
export function previewImage(business: PreviewBusiness, siteUrl: string) {
    const photo = business.work?.find((w) => w.image);
    if (photo) return { url: absolute(photo.image, siteUrl), width: photo.width, height: photo.height, large: true };
    if (business.business_logo) return { url: absolute(business.business_logo, siteUrl), large: false };
    const name = CATEGORY_IMAGE[artThemeFor(business.business_category)] || "spa";
    return { url: `${siteUrl}/images/booking/og-${name}.jpg`, width: 1200, height: 630, large: true };
}

export function bookingPreview(
    business: PreviewBusiness,
    opts: { siteUrl: string; siteName: string; jsonLd?: object }
): string {
    const url = `${opts.siteUrl}/book/${encodeURIComponent(business.slug)}`;
    const name = business.business_name;
    const title = `${name} · Book online`;
    const description = previewDescription(business);
    const image = previewImage(business, opts.siteUrl);
    const services = (business.services || []).slice(0, 30);
    const jsonLd = opts.jsonLd ? JSON.stringify(opts.jsonLd).replaceAll("<", "\\u003c") : "";

    return `<!doctype html>
<html lang="en-KE">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<meta name="robots" content="index, follow" />
<link rel="canonical" href="${esc(url)}" />
<link rel="icon" href="/favicon.ico" sizes="32x32" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="${esc(opts.siteName)}" />
<meta property="og:locale" content="en_KE" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${esc(url)}" />
<meta property="og:image" content="${esc(image.url)}" />
${image.width && image.height ? `<meta property="og:image:width" content="${image.width}" />\n<meta property="og:image:height" content="${image.height}" />\n` : ""}<meta property="og:image:alt" content="${esc(name)}" />
<meta name="twitter:card" content="${image.large ? "summary_large_image" : "summary"}" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="${esc(image.url)}" />
${jsonLd ? `<script type="application/ld+json">${jsonLd}</script>\n` : ""}</head>
<body>
<main>
<h1>${esc(name)}</h1>
${business.business_category_label ? `<p>${esc(business.business_category_label)}</p>\n` : ""}<p>${esc(description)}</p>
${services.length ? `<h2>Services</h2>\n<ul>\n${services.map((s) => `<li>${esc(s.service_name)}${Number(s.price) ? `: KES ${esc(String(Number(s.price)))}` : ""}</li>`).join("\n")}\n</ul>\n` : ""}<p><a href="${esc(url)}">Book an appointment at ${esc(name)}</a></p>
</main>
</body>
</html>
`;
}
