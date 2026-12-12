/**
 * "What do you do?": the trades an owner can pick when setting up a business,
 * and the starter presets each one gets. Every trade has the same Velora
 * features underneath; only these presets change (suggested services, the word
 * for the people who book, and a few tips).
 *
 * The ids, labels and category codes must match the backend list in
 * velora/business/types.py (genmarstech/softwares). Picking a type sets the
 * broader category there.
 *
 * Prices are starting points in KES for Nairobi; owners edit them before saving.
 */

import type { CategoryCode } from "./categoryLinks";

export type BusinessTypeId =
    | "barber"
    | "salon"
    | "braids"
    | "nails"
    | "makeup"
    | "lashes"
    | "spa"
    | "massage"
    | "skin"
    | "tattoo"
    | "fitness"
    | "photography"
    | "tutoring"
    | "carwash"
    | "clinic"
    | "other";

export interface StarterService {
    name: string;
    description: string;
    minutes: number;
    price: number;
}

export interface TypeTerms {
    /** One person who books: "client", "patient", "student" ... */
    client: string;
    /** Several of them. */
    clients: string;
}

export interface BusinessType {
    id: BusinessTypeId;
    label: string;
    /** A few words under the label in the picker. */
    hint: string;
    category: CategoryCode;
    terms: TypeTerms;
    /** Example business name for the name box. */
    example: string;
    services: StarterService[];
    /** Tips shown beside the services step, on top of the usual ones. */
    tips: { title: string; text: string }[];
}

const people = (client: string, clients = `${client}s`): TypeTerms => ({ client, clients });

export const BUSINESS_TYPES: BusinessType[] = [
    {
        id: "barber",
        label: "Barbershop",
        hint: "Cuts, fades, shaves",
        category: "BSC",
        terms: people("client"),
        example: "e.g. Fade Masters Kinyozi",
        services: [
            { name: "Haircut", description: "Clipper or scissor cut, finished with a line-up.", minutes: 30, price: 400 },
            { name: "Skin fade", description: "Fade to the skin with a sharp line-up.", minutes: 45, price: 600 },
            { name: "Beard trim & shape", description: "Trim, shape and hot towel.", minutes: 20, price: 300 },
            { name: "Kids' cut", description: "For under 12s.", minutes: 25, price: 300 },
            { name: "Haircut & beard", description: "Full cut plus beard trim and shape.", minutes: 50, price: 700 },
        ],
        tips: [
            {
                title: "Walk-ins and bookings together",
                text: "Add walk-ins from your Bookings page, so the free times clients see online stay true.",
            },
        ],
    },
    {
        id: "salon",
        label: "Hair salon",
        hint: "Wash, style, colour, treatments",
        category: "SC",
        terms: people("client"),
        example: "e.g. Glow Beauty Studio",
        services: [
            { name: "Wash & blow-dry", description: "Shampoo, condition and blow-dry.", minutes: 60, price: 1000 },
            { name: "Silk press", description: "Wash, treatment and silk press on natural hair.", minutes: 120, price: 2500 },
            { name: "Relaxer & style", description: "Relaxer on new growth, treatment and style.", minutes: 120, price: 2500 },
            { name: "Weave installation", description: "Sew-in or glue-less install. Hair not included.", minutes: 150, price: 3000 },
            { name: "Hair treatment", description: "Deep conditioning or protein treatment.", minutes: 45, price: 1200 },
        ],
        tips: [
            {
                title: "Say if hair is included",
                text: "For weaves and wigs, say in the description whether the price includes the hair.",
            },
        ],
    },
    {
        id: "braids",
        label: "Braids & locs",
        hint: "Knotless, cornrows, locs",
        category: "SPC",
        terms: people("client"),
        example: "e.g. Wanjiru Braids",
        services: [
            { name: "Knotless braids, medium", description: "Mid-back length. Braiding hair not included.", minutes: 300, price: 4500 },
            { name: "Cornrows", description: "Straight-back or simple pattern, no extensions.", minutes: 90, price: 1500 },
            { name: "Box braids", description: "Shoulder length, medium size.", minutes: 240, price: 3500 },
            { name: "Loc retwist", description: "Retwist and style.", minutes: 120, price: 2500 },
            { name: "Takedown", description: "Removing old braids and a wash.", minutes: 90, price: 1000 },
        ],
        tips: [
            {
                title: "Time long styles honestly",
                text: "Knotless braids can take five hours or more. A true time keeps your day from running over.",
            },
        ],
    },
    {
        id: "nails",
        label: "Nails",
        hint: "Gel, acrylics, pedicures",
        category: "SPC",
        terms: people("client"),
        example: "e.g. Polished by Amani",
        services: [
            { name: "Gel manicure", description: "Shape, cuticle care and gel polish.", minutes: 60, price: 1500 },
            { name: "Acrylic full set", description: "Acrylic extensions with gel polish.", minutes: 90, price: 2500 },
            { name: "Gel pedicure", description: "Soak, scrub, cuticle care and gel polish.", minutes: 60, price: 1800 },
            { name: "Infill", description: "Refill for acrylic or gel extensions.", minutes: 60, price: 1500 },
            { name: "Nail art (per set)", description: "Designs added to any set.", minutes: 30, price: 500 },
        ],
        tips: [
            {
                title: "Post your sets",
                text: "Photos of your nail art on the Our work page help clients pick, and book, the look they want.",
            },
        ],
    },
    {
        id: "makeup",
        label: "Makeup artist",
        hint: "Bridal, events, photo shoots",
        category: "SPC",
        terms: people("client"),
        example: "e.g. Faces by Achieng",
        services: [
            { name: "Event makeup", description: "Full face for a party, dinner or event.", minutes: 60, price: 3000 },
            { name: "Bridal makeup", description: "Bridal look with lashes. Trial booked separately.", minutes: 120, price: 10000 },
            { name: "Bridal trial", description: "Try the bridal look before the day.", minutes: 90, price: 4000 },
            { name: "Photo shoot makeup", description: "Camera-ready makeup for shoots.", minutes: 60, price: 3500 },
        ],
        tips: [
            {
                title: "A deposit for big days",
                text: "Add a deposit to bridal bookings so the date is held only for clients who mean it.",
            },
        ],
    },
    {
        id: "lashes",
        label: "Lashes & brows",
        hint: "Extensions, lifts, microblading",
        category: "SPC",
        terms: people("client"),
        example: "e.g. Lash Lounge Westlands",
        services: [
            { name: "Classic lash set", description: "One extension per natural lash.", minutes: 90, price: 2500 },
            { name: "Volume lash set", description: "Fans of fine lashes for a fuller look.", minutes: 120, price: 3500 },
            { name: "Lash refill", description: "Within three weeks of a full set.", minutes: 60, price: 1500 },
            { name: "Brow shape & tint", description: "Threading or wax, with tint.", minutes: 30, price: 800 },
            { name: "Lash lift", description: "Lift and tint of natural lashes.", minutes: 60, price: 2000 },
        ],
        tips: [
            {
                title: "Refills have a time limit",
                text: "Say in the description how many weeks a refill is good for, so clients book the right one.",
            },
        ],
    },
    {
        id: "spa",
        label: "Spa",
        hint: "Facials, massages, packages",
        category: "SP",
        terms: people("guest"),
        example: "e.g. Serenity Day Spa",
        services: [
            { name: "Full body massage", description: "Relaxing Swedish massage.", minutes: 60, price: 3500 },
            { name: "Signature facial", description: "Cleanse, exfoliate, mask and massage.", minutes: 60, price: 3000 },
            { name: "Body scrub", description: "Full body exfoliation with moisturiser.", minutes: 45, price: 2500 },
            { name: "Spa day package", description: "Massage, facial and a manicure.", minutes: 180, price: 9000 },
        ],
        tips: [
            {
                title: "Room time counts",
                text: "Add a few minutes of buffer after treatments that need the room reset.",
            },
        ],
    },
    {
        id: "massage",
        label: "Massage",
        hint: "Deep tissue, sports, relaxation",
        category: "SP",
        terms: people("client"),
        example: "e.g. Healing Hands Massage",
        services: [
            { name: "Relaxation massage, 60 min", description: "Full body, light to medium pressure.", minutes: 60, price: 3000 },
            { name: "Deep tissue massage", description: "Firm pressure for tight muscles.", minutes: 60, price: 3500 },
            { name: "Sports massage", description: "Before or after training.", minutes: 45, price: 3000 },
            { name: "Back, neck & shoulders", description: "Focused massage on the upper body.", minutes: 30, price: 1800 },
        ],
        tips: [
            {
                title: "Home visits",
                text: "If you travel to clients, say which areas you cover in your business description.",
            },
        ],
    },
    {
        id: "skin",
        label: "Skin & beauty clinic",
        hint: "Facials, peels, aesthetics",
        category: "BCC",
        terms: people("client"),
        example: "e.g. Ngozi Skin Clinic",
        services: [
            { name: "Skin consultation", description: "Skin check and a treatment plan.", minutes: 30, price: 1500 },
            { name: "Chemical peel", description: "Peel matched to your skin type.", minutes: 45, price: 6000 },
            { name: "Microneedling", description: "Collagen induction treatment.", minutes: 60, price: 8000 },
            { name: "Dermaplaning", description: "Exfoliation and fine hair removal.", minutes: 45, price: 4000 },
        ],
        tips: [
            {
                title: "Start with a consultation",
                text: "A short consultation as its own service lets new clients book before a treatment.",
            },
        ],
    },
    {
        id: "tattoo",
        label: "Tattoo & piercing",
        hint: "Flash, custom work, piercings",
        category: "SPC",
        terms: people("client"),
        example: "e.g. Inkwell Tattoo Studio",
        services: [
            { name: "Consultation", description: "Talk through your idea, size and placement.", minutes: 30, price: 0 },
            { name: "Small tattoo", description: "Up to palm size, flash or simple design.", minutes: 60, price: 5000 },
            { name: "Half-day session", description: "Custom work, about four hours.", minutes: 240, price: 15000 },
            { name: "Ear piercing", description: "Lobe or helix, jewellery included.", minutes: 20, price: 1500 },
            { name: "Touch-up", description: "Within three months of your tattoo.", minutes: 30, price: 0 },
        ],
        tips: [
            {
                title: "Deposits hold the chair",
                text: "Ask for a deposit on long sessions. It comes off the final price and cuts no-shows.",
            },
        ],
    },
    {
        id: "fitness",
        label: "Fitness & personal training",
        hint: "PT, classes, yoga",
        category: "OTH",
        terms: people("client"),
        example: "e.g. Strong Studio Kilimani",
        services: [
            { name: "Personal training session", description: "One-on-one session with a trainer.", minutes: 60, price: 2000 },
            { name: "Fitness assessment", description: "Goals, measurements and a plan.", minutes: 45, price: 1500 },
            { name: "Group class", description: "Small group class.", minutes: 60, price: 800 },
            { name: "Yoga session", description: "Private or small group yoga.", minutes: 60, price: 1500 },
        ],
        tips: [
            {
                title: "Group classes",
                text: "For a class with many places, add the class as a service and a team member as the coach.",
            },
        ],
    },
    {
        id: "photography",
        label: "Photography",
        hint: "Portraits, events, studio",
        category: "OTH",
        terms: people("client"),
        example: "e.g. Lens & Light Studio",
        services: [
            { name: "Studio portrait session", description: "Up to 10 edited photos.", minutes: 60, price: 5000 },
            { name: "Family shoot", description: "Outdoor or studio, up to 20 edited photos.", minutes: 90, price: 8000 },
            { name: "Graduation shoot", description: "On location, up to 15 edited photos.", minutes: 60, price: 6000 },
            { name: "Event coverage, half day", description: "Up to four hours of coverage.", minutes: 240, price: 25000 },
        ],
        tips: [
            {
                title: "Say what they get",
                text: "Put the number of edited photos and the delivery time in each description.",
            },
        ],
    },
    {
        id: "tutoring",
        label: "Tutoring & lessons",
        hint: "Tuition, music, driving",
        category: "OTH",
        terms: people("student"),
        example: "e.g. Bright Minds Tuition",
        services: [
            { name: "One-on-one lesson", description: "Private lesson in one subject.", minutes: 60, price: 1500 },
            { name: "Exam revision session", description: "Focused revision before exams.", minutes: 90, price: 2000 },
            { name: "Group lesson", description: "Up to five students.", minutes: 60, price: 800 },
            { name: "Trial lesson", description: "A first lesson to see if it is a good fit.", minutes: 30, price: 0 },
        ],
        tips: [
            {
                title: "Online or in person",
                text: "Say in each description where the lesson happens: online, at your place or at the student's home.",
            },
        ],
    },
    {
        id: "carwash",
        label: "Car wash & detailing",
        hint: "Wash, valet, detailing",
        category: "OTH",
        terms: people("customer"),
        example: "e.g. Sparkle Auto Spa",
        services: [
            { name: "Exterior wash", description: "Body wash, wheels and dry.", minutes: 30, price: 400 },
            { name: "Full wash", description: "Inside and out, with vacuum.", minutes: 45, price: 800 },
            { name: "Interior detailing", description: "Seats, carpets and dashboard deep clean.", minutes: 120, price: 3500 },
            { name: "Engine wash", description: "Degrease and rinse.", minutes: 30, price: 800 },
            { name: "Full detail & polish", description: "Full detail with machine polish and wax.", minutes: 240, price: 8000 },
        ],
        tips: [
            {
                title: "One bay, one booking",
                text: "Add each wash bay or detailer as a team member, so two cars are never booked into one bay.",
            },
        ],
    },
    {
        id: "clinic",
        label: "Health clinic",
        hint: "Doctors, dental, physio",
        category: "OTH",
        terms: people("patient"),
        example: "e.g. Afya Family Clinic",
        services: [
            { name: "General consultation", description: "See a doctor about any concern.", minutes: 20, price: 1500 },
            { name: "Dental check-up & cleaning", description: "Examination and scale and polish.", minutes: 45, price: 3500 },
            { name: "Physiotherapy session", description: "Assessment or follow-up treatment.", minutes: 45, price: 3000 },
            { name: "Follow-up visit", description: "Review after an earlier visit.", minutes: 15, price: 1000 },
        ],
        tips: [
            {
                title: "Keep medical notes elsewhere",
                text: "Velora is for booking. Keep medical records in your clinic's own system.",
            },
        ],
    },
];

/** Starters for "Other": owners rename them to fit what they do. */
export const OTHER_TYPE: BusinessType = {
    id: "other",
    label: "Other",
    hint: "Tell us what you do",
    category: "OTH",
    terms: people("client"),
    example: "e.g. Your business name",
    services: [
        { name: "Consultation", description: "A first meeting to talk through what you need.", minutes: 30, price: 1000 },
        { name: "Standard session", description: "", minutes: 60, price: 2000 },
        { name: "Long session", description: "", minutes: 120, price: 3500 },
        { name: "Follow-up", description: "", minutes: 30, price: 1000 },
    ],
    tips: [
        {
            title: "Rename the starters",
            text: "Change the names, times and prices to match what you offer. Nothing is saved until you add it.",
        },
    ],
};

export const ALL_TYPES: BusinessType[] = [...BUSINESS_TYPES, OTHER_TYPE];

const BY_ID = new Map<string, BusinessType>(ALL_TYPES.map((t) => [t.id, t]));

/** Businesses made before types existed only have a category. */
const FROM_CATEGORY: Record<string, BusinessTypeId> = { SC: "salon", BSC: "barber", SP: "spa", BCC: "skin" };

export function businessTypeById(id?: string | null): BusinessType | null {
    return (id && BY_ID.get(id)) || null;
}

/** The type for a saved business, falling back to its category, then to a general preset. */
export function businessTypeFor(business?: { business_type?: string | null; business_category?: string | null } | null): BusinessType {
    return (
        businessTypeById(business?.business_type) ||
        businessTypeById(FROM_CATEGORY[business?.business_category || ""]) ||
        OTHER_TYPE
    );
}

/** The word for the people a business serves: "Clients", "Patients", "Students"... */
export function clientWord(
    business?: { business_type?: string | null; business_category?: string | null } | null,
    { plural = true, capital = false } = {}
): string {
    const terms = businessTypeFor(business).terms;
    const word = plural ? terms.clients : terms.client;
    return capital ? word.charAt(0).toUpperCase() + word.slice(1) : word;
}
