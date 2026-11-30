import type { CategorySlug } from "../../lib/categoryLinks";

/**
 * Words and pictures for each category landing page (/salon, /spa, /tattoo ...).
 * Same voice as content.tsx: warm, plain, British spelling, KES, Kenyan names,
 * and only promises the product keeps today. Sample businesses are made up.
 */
export type CategoryPage = {
    /** Tab title, e.g. "Velora for salons". */
    title: string;
    /** Short name used in buttons and the "other businesses" list. */
    label: string;
    /** Who they are, plural, for sentences: "salons", "tattoo artists". */
    plural: string;
    /** What a client of theirs is called in this trade. */
    clientWord: string;
    eyebrow: string;
    heading: string;
    accent: string;
    intro: string;
    photo: string;
    /** Works alone more often than with a team. */
    solo: boolean;
    points: { title: string; text: string }[];
    sample: { name: string; slug: string; services: { name: string; minutes: number; price: number }[] };
};

const shared = {
    link: {
        title: "A link of your own",
        text: "Share it on WhatsApp, Instagram and your Google profile. Clients pick a service and a free time without a single DM.",
    },
    solo: {
        title: "Built for one, ready for more",
        text: "Start on your own. When you take on an assistant, add them with their own hours and services.",
    },
};

export const CATEGORY_PAGES: Record<CategorySlug, CategoryPage> = {
    salon: {
        title: "Velora for salons",
        label: "Salons",
        plural: "salons",
        clientWord: "clients",
        eyebrow: "Velora for salons",
        heading: "Your salon, fully booked.",
        accent: "Without the back-and-forth.",
        intro: "Clients book a wash, a silk press or a full colour from your own link, at times your stylists are really free. You get your evenings back.",
        photo: "/images/categories/salon.webp",
        solo: false,
        points: [
            {
                title: "Every stylist, one calendar",
                text: "Each stylist has their own hours and services, so a four-hour colour never lands on top of a quick trim.",
            },
            shared.link,
            {
                title: "Long and short, side by side",
                text: "Set how long each service takes. Velora only offers times that fit, from a 30-minute blow-dry to a day of braids.",
            },
        ],
        sample: {
            name: "Amani Hair Studio",
            slug: "amani-hair-studio",
            services: [
                { name: "Silk press", minutes: 90, price: 2500 },
                { name: "Wash & blow-dry", minutes: 60, price: 1200 },
                { name: "Knotless braids", minutes: 300, price: 4500 },
                { name: "Gel manicure", minutes: 45, price: 1500 },
            ],
        },
    },
    barber: {
        title: "Velora for barbershops",
        label: "Barbershops",
        plural: "barbershops",
        clientWord: "clients",
        eyebrow: "Velora for barbershops",
        heading: "Keep every chair busy.",
        accent: "A fair queue, no guesswork.",
        intro: "Regulars book their cut ahead and walk-ins fill the gaps. Every barber sees their day at a glance, and nobody waits an hour for a fade.",
        photo: "/images/marketing/solutions-barbershops.webp",
        solo: false,
        points: [
            {
                title: "Each barber, their own chair",
                text: "Hours, days off and services for every barber, so clients book the person they trust.",
            },
            shared.link,
            {
                title: "Walk-ins on the same calendar",
                text: "Add a walk-in in seconds. Online bookings and the queue at the door never clash.",
            },
        ],
        sample: {
            name: "Fresh Cuts Barbers",
            slug: "fresh-cuts-barbers",
            services: [
                { name: "Haircut", minutes: 30, price: 500 },
                { name: "Fade & beard trim", minutes: 45, price: 800 },
                { name: "Kids cut", minutes: 30, price: 400 },
                { name: "Hot towel shave", minutes: 30, price: 600 },
            ],
        },
    },
    spa: {
        title: "Velora for spas",
        label: "Spas",
        plural: "spas",
        clientWord: "guests",
        eyebrow: "Velora for spas & wellness",
        heading: "Calm from the first click.",
        accent: "Treatments booked with room to breathe.",
        intro: "Guests choose a massage, a facial or a full ritual and a therapist who is free. Longer treatments get the time they need, so the day never feels rushed.",
        photo: "/images/marketing/solutions-spas.webp",
        solo: false,
        points: [
            {
                title: "Therapists and their treatments",
                text: "Link each treatment to the therapists who offer it. Guests only see who can really do it.",
            },
            shared.link,
            {
                title: "A quiet, organised day",
                text: "Confirmations go out for you, and your team sees the whole day on one calm dashboard.",
            },
        ],
        sample: {
            name: "Utulivu Spa",
            slug: "utulivu-spa",
            services: [
                { name: "Swedish massage", minutes: 60, price: 4000 },
                { name: "Deep tissue massage", minutes: 75, price: 4500 },
                { name: "Signature facial", minutes: 60, price: 3500 },
                { name: "Hot stone ritual", minutes: 90, price: 5000 },
            ],
        },
    },
    clinic: {
        title: "Velora for beauty clinics",
        label: "Beauty clinics",
        plural: "beauty clinics",
        clientWord: "clients",
        eyebrow: "Velora for beauty clinics",
        heading: "Care that starts at booking.",
        accent: "Clear, calm and on time.",
        intro: "Consultations and treatments booked online, each with the time it really takes. Clients know what to expect, and your practitioners know who is coming.",
        photo: "/images/marketing/solutions-clinics.webp",
        solo: false,
        points: [
            {
                title: "The right practitioner",
                text: "Each treatment is linked to the people qualified to do it, with their own working hours.",
            },
            shared.link,
            {
                title: "Every visit on record",
                text: "Each client's history in one place, so the next treatment picks up where the last one ended.",
            },
        ],
        sample: {
            name: "Ngozi Skin Clinic",
            slug: "ngozi-skin-clinic",
            services: [
                { name: "Skin consultation", minutes: 30, price: 1500 },
                { name: "Chemical peel", minutes: 45, price: 6000 },
                { name: "Microneedling", minutes: 60, price: 8000 },
                { name: "Dermaplaning", minutes: 45, price: 4000 },
            ],
        },
    },
    nails: {
        title: "Velora for nail techs",
        label: "Nail techs",
        plural: "nail techs",
        clientWord: "clients",
        eyebrow: "Velora for nail techs",
        heading: "Nails booked. Polish ready.",
        accent: "No more back-and-forth on DM.",
        intro: "Clients pick a gel set, acrylics or a pedicure and a time you are free, while you finish the set in front of you.",
        photo: "/images/categories/nails.webp",
        solo: true,
        points: [
            shared.link,
            {
                title: "Your hours, your rules",
                text: "Set the days and hours you work. Clients only see the times you are really free.",
            },
            shared.solo,
        ],
        sample: {
            name: "Nails by Wanjiru",
            slug: "nails-by-wanjiru",
            services: [
                { name: "Gel manicure", minutes: 45, price: 1500 },
                { name: "Acrylic full set", minutes: 90, price: 2500 },
                { name: "Spa pedicure", minutes: 60, price: 1800 },
                { name: "Nail art", minutes: 30, price: 800 },
            ],
        },
    },
    makeup: {
        title: "Velora for makeup artists",
        label: "Makeup artists",
        plural: "makeup artists",
        clientWord: "clients",
        eyebrow: "Velora for makeup artists",
        heading: "Your glam, booked ahead.",
        accent: "From soft glam to the big day.",
        intro: "Clients book a trial, an event look or a bridal session from your own link. You see your week at a glance and never double-book a Saturday.",
        photo: "/images/categories/makeup.webp",
        solo: true,
        points: [
            shared.link,
            {
                title: "Long sessions, no clashes",
                text: "Bridal looks take hours. Velora blocks the full time, so nobody else books into it.",
            },
            shared.solo,
        ],
        sample: {
            name: "Glam by Achieng",
            slug: "glam-by-achieng",
            services: [
                { name: "Soft glam", minutes: 60, price: 3500 },
                { name: "Bridal makeup", minutes: 120, price: 15000 },
                { name: "Makeup trial", minutes: 75, price: 4000 },
                { name: "Brow shape & tint", minutes: 30, price: 1000 },
            ],
        },
    },
    lashes: {
        title: "Velora for lash artists",
        label: "Lash artists",
        plural: "lash artists",
        clientWord: "clients",
        eyebrow: "Velora for lash artists",
        heading: "Full sets, fully booked.",
        accent: "Refills that come back on time.",
        intro: "Clients book a classic set, a volume set or their refill from your link, and come back knowing exactly when their next one is.",
        photo: "/images/categories/lashes.webp",
        solo: true,
        points: [
            shared.link,
            {
                title: "Refills made easy",
                text: "Returning clients rebook from their own link in a few taps, so your refill diary fills itself.",
            },
            shared.solo,
        ],
        sample: {
            name: "Lashes by Njeri",
            slug: "lashes-by-njeri",
            services: [
                { name: "Classic full set", minutes: 90, price: 2500 },
                { name: "Volume full set", minutes: 120, price: 3500 },
                { name: "Lash refill", minutes: 60, price: 1500 },
                { name: "Lash lift & tint", minutes: 60, price: 2000 },
            ],
        },
    },
    braids: {
        title: "Velora for braiders",
        label: "Braiders",
        plural: "braiders",
        clientWord: "clients",
        eyebrow: "Velora for braiders",
        heading: "Long styles, booked right.",
        accent: "Every hour of it on the calendar.",
        intro: "Knotless, cornrows or locs: clients book the style and the time it really takes, so a six-hour set never collides with the next client.",
        photo: "/images/categories/braids.webp",
        solo: true,
        points: [
            shared.link,
            {
                title: "Time that fits the style",
                text: "Give each style its real length. Velora only offers start times that leave room to finish.",
            },
            shared.solo,
        ],
        sample: {
            name: "Braids by Akinyi",
            slug: "braids-by-akinyi",
            services: [
                { name: "Knotless braids", minutes: 300, price: 4000 },
                { name: "Cornrows", minutes: 60, price: 1000 },
                { name: "Locs retwist", minutes: 120, price: 2000 },
                { name: "Passion twists", minutes: 180, price: 3000 },
            ],
        },
    },
    tattoo: {
        title: "Velora for tattoo artists",
        label: "Tattoo artists",
        plural: "tattoo artists",
        clientWord: "clients",
        eyebrow: "Velora for tattoo artists",
        heading: "Your chair, your schedule.",
        accent: "Sessions booked, not chased.",
        intro: "Clients book a consultation, a small piece or a long session straight from your link. You stay on the needle, not on your phone.",
        photo: "/images/categories/tattoo.webp",
        solo: true,
        points: [
            shared.link,
            {
                title: "Consults to full sessions",
                text: "A quick consultation and a four-hour session each get the time they need on your calendar.",
            },
            shared.solo,
        ],
        sample: {
            name: "Ink by Otieno",
            slug: "ink-by-otieno",
            services: [
                { name: "Consultation", minutes: 30, price: 0 },
                { name: "Small tattoo", minutes: 60, price: 3000 },
                { name: "Half-day session", minutes: 240, price: 15000 },
                { name: "Touch-up", minutes: 45, price: 1500 },
            ],
        },
    },
    pro: {
        title: "Velora for beauty professionals",
        label: "Beauty professionals",
        plural: "beauty professionals",
        clientWord: "clients",
        eyebrow: "Velora for independent professionals",
        heading: "Work for yourself.",
        accent: "Look fully booked.",
        intro: "Whatever your craft, Velora gives you a booking page of your own, a calendar that respects your hours and a clear view of your week.",
        photo: "/images/marketing/about-studio.webp",
        solo: true,
        points: [
            shared.link,
            {
                title: "Only the times you are free",
                text: "Set your hours and days off. Clients only see the times you can really take them.",
            },
            shared.solo,
        ],
        sample: {
            name: "Studio Wairimu",
            slug: "studio-wairimu",
            services: [
                { name: "Soft glam", minutes: 60, price: 3500 },
                { name: "Gel manicure", minutes: 45, price: 1500 },
                { name: "Lash refill", minutes: 60, price: 1500 },
                { name: "Brow shape & tint", minutes: 30, price: 1000 },
            ],
        },
    },
};
