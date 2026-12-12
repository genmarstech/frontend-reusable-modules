/**
 * Short promo links for each kind of business: getvelora.co.ke/salon, /spa, /tattoo ...
 * Each one opens a landing page written for that trade, and its "Get started" button
 * carries the business category through sign-up so onboarding has it picked already.
 *
 * Kept free of imports: vite.config.ts reads it to list these pages in sitemap.xml.
 * Before adding a slug, check it is not already a route in src/routes/DefaultRoutes.tsx.
 */

/** Business category codes, as the backend stores them (business/models.py). */
export type CategoryCode = "SC" | "BSC" | "SP" | "BCC" | "SPC" | "OTH";

export const CATEGORY_SLUGS = [
    "salon",
    "barber",
    "spa",
    "clinic",
    "nails",
    "makeup",
    "lashes",
    "braids",
    "tattoo",
    "pro",
] as const;

export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

/** Other spellings people may type. Each redirects to its main link (a 308 in vercel.json; the build checks it). */
export const CATEGORY_ALIASES: Record<string, CategorySlug> = {
    salons: "salon",
    hair: "salon",
    barbers: "barber",
    barbershop: "barber",
    kinyozi: "barber",
    spas: "spa",
    wellness: "spa",
    "beauty-clinic": "clinic",
    skin: "clinic",
    aesthetics: "clinic",
    nail: "nails",
    "make-up": "makeup",
    mua: "makeup",
    lash: "lashes",
    braiding: "braids",
    braider: "braids",
    tattoos: "tattoo",
    ink: "tattoo",
    freelance: "pro",
    freelancer: "pro",
    solo: "pro",
};

/** The category each link preselects in onboarding. Solo trades are Beauty Professionals. */
export const CATEGORY_CODE: Record<CategorySlug, CategoryCode> = {
    salon: "SC",
    barber: "BSC",
    spa: "SP",
    clinic: "BCC",
    nails: "SPC",
    makeup: "SPC",
    lashes: "SPC",
    braids: "SPC",
    tattoo: "SPC",
    pro: "SPC",
};

/**
 * The trade each link preselects at "What do you do?" (ids from src/lib/businessTypes.ts,
 * kept as plain strings so this file stays import-free). /pro covers several trades, so
 * the owner picks.
 */
export const CATEGORY_TYPE: Record<CategorySlug, string | null> = {
    salon: "salon",
    barber: "barber",
    spa: "spa",
    clinic: "skin",
    nails: "nails",
    makeup: "makeup",
    lashes: "lashes",
    braids: "braids",
    tattoo: "tattoo",
    pro: null,
};

export const isCategorySlug = (value: string | null | undefined): value is CategorySlug =>
    !!value && (CATEGORY_SLUGS as readonly string[]).includes(value);
