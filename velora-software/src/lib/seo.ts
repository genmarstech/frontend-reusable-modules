/**
 * How Velora shows up in search results and link previews.
 *
 * Many products online are called "Velora", so in search we are always "Velora Bookings"
 * (also known as "Bookings by Velora"). The logo and wordmark in the app stay "velora.".
 *
 * Kept free of imports: vite.config.ts reads it to write each public page's <head>
 * (title, description, canonical link, social previews) into the built HTML, and to
 * build sitemap.xml, so search engines and WhatsApp previews see the right text
 * without running JavaScript. The pages read the same entries, so the two never drift.
 */

export const SEO_BRAND = {
    /** The name in every title, link preview and Google's site name. */
    name: "Velora Bookings",
    /** Other names people search for us by. Google reads these from the structured data. */
    alternateNames: [
        "Bookings by Velora",
        "Velora Booking",
        "Velora Bookings Kenya",
        "Velora booking software",
        "getvelora",
        "Velora",
    ],
    /** Title of the home page, and of any page that does not set its own. */
    homeTitle: "Velora Bookings · Salon & beauty booking software in Kenya",
    description:
        "Velora Bookings is online booking software for salons, barbershops, spas and beauty professionals in Kenya. Take bookings from your own link, send reminders and get paid by M-Pesa.",
    parentCompany: "Genmars Tech",
} as const;

/** Monthly plan prices in KES, for the structured data. Keep in step with FALLBACK_PLANS in plans.ts. */
export const PLAN_PRICES_KES = [400, 750, 1000];

export type PageSeo = {
    /** Goes before " · Velora Bookings". Lead with the words people search for. */
    title: string;
    /** 120 to 160 characters reads best in Google. */
    description: string;
};

/** Every public page that should be found in search, by path. Sitemap order follows this. */
export const PAGE_SEO: Record<string, PageSeo> = {
    "/": { title: "", description: SEO_BRAND.description },
    "/features": {
        title: "Features: online booking, reminders & M-Pesa payments",
        description:
            "Online booking from your own link, client records, team schedules, reminders, M-Pesa payments and reports. Everything a salon, spa or barbershop in Kenya needs.",
    },
    "/solutions": {
        title: "Booking software for salons, barbers, spas & clinics",
        description:
            "Velora Bookings fits beauty salons, barbershops, spas, beauty clinics and independent beauty professionals across Kenya, from one chair to a full team.",
    },
    "/how-it-works": {
        title: "How it works",
        description:
            "Create your Velora Bookings account, add your services, team and opening hours, then share your booking link. Clients book themselves in minutes.",
    },
    "/pricing": {
        title: "Pricing from KES 400 a month",
        description:
            "Velora Bookings plans start at KES 400 a month, paid by M-Pesa. New owners get their first month of Standard or Premium for KES 350. No contracts.",
    },
    "/about": {
        title: "About us",
        description:
            "Velora Bookings is a bookings and appointments platform made in Kenya by Genmars Tech for salons, spas, barbershops and beauty professionals.",
    },
    "/whats-new": {
        title: "What’s new",
        description:
            "Every Velora Bookings update for salons, spas, barbershops and beauty professionals, newest first.",
    },
    "/help": {
        title: "Get help: tutorials and support",
        description:
            "Watch the Velora Bookings video tutorial, follow step-by-step guides, or call and WhatsApp our team on 0795 980 484 for help with your booking page.",
    },
    "/salon": {
        title: "Salon booking software in Kenya",
        description:
            "Let clients book a wash, a silk press or a full colour online at times your stylists are really free. Velora Bookings for hair and beauty salons in Kenya.",
    },
    "/barber": {
        title: "Barbershop booking app for kinyozis in Kenya",
        description:
            "Regulars book their cut ahead and walk-ins fill the gaps. Velora Bookings gives every barber their own chair and calendar. Made for barbershops in Kenya.",
    },
    "/spa": {
        title: "Spa booking software in Kenya",
        description:
            "Guests choose a massage, a facial or a full ritual with a free therapist. Velora Bookings keeps longer treatments on time for spas and wellness centres in Kenya.",
    },
    "/clinic": {
        title: "Beauty clinic appointment software in Kenya",
        description:
            "Consultations and treatments booked online, each with the time it really takes. Velora Bookings for beauty, skin and aesthetics clinics in Kenya.",
    },
    "/nails": {
        title: "Booking app for nail techs and nail bars",
        description:
            "Clients pick a gel set, acrylics or a pedicure and a time you are free, straight from your link. Velora Bookings for nail techs and nail bars in Kenya.",
    },
    "/makeup": {
        title: "Booking app for makeup artists",
        description:
            "Clients book a trial, an event look or a bridal session from your own link, and you never double-book a Saturday. Velora Bookings for makeup artists in Kenya.",
    },
    "/lashes": {
        title: "Booking app for lash artists",
        description:
            "Clients book a classic set, a volume set or their refill from your link and know when the next one is due. Velora Bookings for lash artists in Kenya.",
    },
    "/braids": {
        title: "Booking app for braiders",
        description:
            "Knotless, cornrows or locs: clients book the style and the time it really takes, so long sets never clash. Velora Bookings for braiders in Kenya.",
    },
    "/tattoo": {
        title: "Booking app for tattoo artists",
        description:
            "Clients book a consultation, a small piece or a long session straight from your link. Velora Bookings for tattoo artists and studios in Kenya.",
    },
    "/pro": {
        title: "Booking app for beauty professionals",
        description:
            "A booking page of your own, a calendar that respects your hours and a clear view of your week. Velora Bookings for independent beauty pros in Kenya.",
    },
    "/register": {
        title: "Create your business account",
        description:
            "Sign up for Velora Bookings and get your salon, spa or barbershop's own booking link in minutes. Plans from KES 400 a month, paid by M-Pesa.",
    },
    "/login": {
        title: "Log in",
        description: "Log in to Velora Bookings to see today's appointments, your team's schedule and your bookings.",
    },
    "/terms": {
        title: "Terms of Service",
        description: "The terms for using Velora Bookings, the bookings and appointments platform by Genmars Tech.",
    },
    "/privacy": {
        title: "Privacy Policy",
        description: "How Velora Bookings collects, uses and protects personal information.",
    },
};

/** "Features · Velora Bookings". An empty or missing title gives the home page title. */
export function seoTitle(title?: string): string {
    return title ? `${title} · ${SEO_BRAND.name}` : SEO_BRAND.homeTitle;
}

/**
 * Structured data for Google (JSON-LD), on every page. It tells Google the site's name is
 * "Velora Bookings" (with the other names we go by), who makes it, and what it costs.
 */
export function siteJsonLd(siteUrl: string, prices: number[] = PLAN_PRICES_KES): object {
    const logo = `${siteUrl}/icon-512.png`;
    return {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebSite",
                "@id": `${siteUrl}/#website`,
                url: `${siteUrl}/`,
                name: SEO_BRAND.name,
                alternateName: SEO_BRAND.alternateNames,
                description: SEO_BRAND.description,
                inLanguage: "en-KE",
                publisher: { "@id": `${siteUrl}/#organization` },
            },
            {
                "@type": "Organization",
                "@id": `${siteUrl}/#organization`,
                name: SEO_BRAND.name,
                alternateName: SEO_BRAND.alternateNames,
                url: `${siteUrl}/`,
                logo: { "@type": "ImageObject", url: logo, width: 512, height: 512 },
                areaServed: { "@type": "Country", name: "Kenya" },
                parentOrganization: { "@type": "Organization", name: SEO_BRAND.parentCompany },
            },
            {
                "@type": "SoftwareApplication",
                "@id": `${siteUrl}/#software`,
                name: SEO_BRAND.name,
                alternateName: SEO_BRAND.alternateNames,
                url: `${siteUrl}/`,
                image: `${siteUrl}/og-image.png`,
                description: SEO_BRAND.description,
                applicationCategory: "BusinessApplication",
                applicationSubCategory: "Appointment booking software",
                operatingSystem: "Web, Android, iOS",
                areaServed: { "@type": "Country", name: "Kenya" },
                audience: {
                    "@type": "BusinessAudience",
                    audienceType: "Salons, barbershops, spas, beauty clinics and beauty professionals",
                },
                offers: {
                    "@type": "AggregateOffer",
                    priceCurrency: "KES",
                    lowPrice: Math.min(...prices),
                    highPrice: Math.max(...prices),
                    offerCount: prices.length,
                    url: `${siteUrl}/pricing`,
                },
                publisher: { "@id": `${siteUrl}/#organization` },
            },
        ],
    };
}

/** schema.org type for each business category code (business/models.py). */
const BUSINESS_TYPE: Record<string, string> = {
    SC: "BeautySalon",
    BSC: "HairSalon",
    SP: "DaySpa",
    BCC: "HealthAndBeautyBusiness",
    SPC: "HealthAndBeautyBusiness",
};

/** A closer schema.org type for some trades (src/lib/businessTypes.ts); others use the category's. */
const TRADE_TYPE: Record<string, string> = {
    nails: "NailSalon",
    tattoo: "TattooParlor",
    fitness: "ExerciseGym",
    photography: "ProfessionalService",
    tutoring: "EducationalOrganization",
    carwash: "AutoWash",
    clinic: "MedicalClinic",
};

/** Structured data for a business's public booking page (/book/<slug>): who they are and what they offer. */
export function businessJsonLd(
    siteUrl: string,
    business: {
        slug: string;
        business_name: string;
        business_description: string;
        business_category: string;
        business_type?: string;
        business_logo: string | null;
        services: { service_name: string; service_description: string | null; price: string }[];
    }
): object {
    const url = `${siteUrl}/book/${business.slug}`;
    return {
        "@context": "https://schema.org",
        "@type": TRADE_TYPE[business.business_type || ""] || BUSINESS_TYPE[business.business_category] || "LocalBusiness",
        "@id": `${url}#business`,
        name: business.business_name,
        url,
        ...(business.business_description ? { description: business.business_description } : {}),
        ...(business.business_logo ? { logo: business.business_logo, image: business.business_logo } : {}),
        priceRange: "KES",
        currenciesAccepted: "KES",
        potentialAction: {
            "@type": "ReserveAction",
            target: { "@type": "EntryPoint", urlTemplate: url, actionPlatform: ["https://schema.org/DesktopWebPlatform", "https://schema.org/MobileWebPlatform"] },
            result: { "@type": "Reservation", name: `Appointment at ${business.business_name}` },
        },
        ...(business.services.length
            ? {
                  hasOfferCatalog: {
                      "@type": "OfferCatalog",
                      name: "Services",
                      itemListElement: business.services.slice(0, 50).map((s) => ({
                          "@type": "Offer",
                          price: Number(s.price) || 0,
                          priceCurrency: "KES",
                          itemOffered: {
                              "@type": "Service",
                              name: s.service_name,
                              ...(s.service_description ? { description: s.service_description } : {}),
                          },
                      })),
                  },
              }
            : {}),
        provider: { "@id": `${siteUrl}/#organization` },
    };
}
