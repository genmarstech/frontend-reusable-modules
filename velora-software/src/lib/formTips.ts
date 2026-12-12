/**
 * The "Good practice" tips shown beside onboarding steps and dashboard forms
 * (rendered by <FormTips />). Keep each tip short and true to how Velora works.
 *
 * `fields` ties a tip to inputs: when one of them has focus, that tip is
 * highlighted. A field matches by its `data-tip` (set by <Field tip="..." />),
 * its `id` or its `name`.
 */

export type TipArt = "profile" | "services" | "team" | "hours" | "rules" | "share" | "plan" | "timeoff";

export interface Tip {
    title: string;
    text: string;
    fields?: string[];
}

export interface TipSet {
    /** Remembers "Hide tips" per set. */
    id: string;
    heading: string;
    art: TipArt;
    tips: Tip[];
}

const profile: Tip[] = [
    {
        title: "Pick the closest trade",
        text: "It sets your starter services and wording. Every trade gets the same features, and you can change it any time.",
        fields: ["business_type", "business_type_other"],
    },
    {
        title: "Use the name on your signboard",
        text: "Returning clients should recognise you at a glance, on your booking page and in their emails.",
        fields: ["business_name"],
    },
    {
        title: "Two short sentences are enough",
        text: "Say what you do best and where you are, for example “Natural hair and braids in Kilimani.”",
        fields: ["business_description"],
    },
    {
        title: "A square logo on a plain background",
        text: "At least 400 × 400 px stays sharp. It sits at the top of your booking page.",
        fields: ["business_logo"],
    },
    {
        title: "The WhatsApp number you actually reply on",
        text: "It shows on your booking page, so clients can reach you about a visit.",
        fields: ["whatsapp_number", "business_email"],
    },
];

export const TIPS: Record<string, TipSet> = {
    onboardingProfile: {
        id: "onboarding-profile",
        heading: "A profile clients trust",
        art: "profile",
        tips: profile,
    },
    onboardingServices: {
        id: "onboarding-services",
        heading: "A menu that books itself",
        art: "services",
        tips: [
            {
                title: "Name it the way clients ask for it",
                text: "“Knotless braids, mid-back” is easier to pick than “Braids 2”.",
                fields: ["service_name"],
            },
            {
                title: "Time it from greeting to goodbye",
                text: "Include washing and drying. Free times are built from this, so too short means a rushed chair.",
                fields: ["duration_minutes"],
            },
            {
                title: "A clear price in KES",
                text: "If it depends on length or extras, enter the starting price and say “from” in the description.",
                fields: ["price"],
            },
            {
                title: "Start with your best sellers",
                text: "Three to five popular services is plenty for today. Add the rest from your dashboard later.",
                fields: ["service_description"],
            },
        ],
    },
    onboardingTeam: {
        id: "onboarding-team",
        heading: "Everyone who takes clients",
        art: "team",
        tips: [
            {
                title: "Include yourself if you work the chair",
                text: "Clients can only book people who are on your team.",
                fields: ["staff_name"],
            },
            {
                title: "An email each person checks",
                text: "Every new booking for them is sent there, so nobody is surprised by a client.",
                fields: ["staff_email"],
            },
            {
                title: "Working alone? Skip this step",
                text: "We add you as the first team member. Add stylists or therapists later from the Team page.",
                fields: ["staff_phone", "id_number"],
            },
        ],
    },
    hours: {
        id: "opening-hours",
        heading: "Hours that match the door",
        art: "hours",
        tips: [
            {
                title: "Use your real closing time",
                text: "Velora only offers times that finish before you close, so late slots never run over.",
                fields: ["hours-open", "hours-close"],
            },
            {
                title: "Add a lunch break",
                text: "Nobody can book across it, and it is easy to clear on busy days.",
                fields: ["hours-break"],
            },
            {
                title: "Untick the days you are shut",
                text: "For one-off closures like public holidays, block Time off under Schedule.",
                fields: ["hours-day"],
            },
        ],
    },
    timeOff: {
        id: "time-off",
        heading: "Plan breaks before they are booked",
        art: "timeoff",
        tips: [
            {
                title: "Block holidays early",
                text: "Add public holidays and leave as soon as you know them. Blocked time disappears from your booking page.",
                fields: ["timeoff-from", "timeoff-until"],
            },
            {
                title: "Check existing bookings",
                text: "Bookings already made are not moved for you. Reschedule them from Bookings first.",
                fields: ["timeoff-who"],
            },
            {
                title: "A clear reason helps the team",
                text: "“Training” or “Madaraka Day” tells everyone why the diary is empty.",
                fields: ["timeoff-reason"],
            },
        ],
    },
    service: {
        id: "service-form",
        heading: "Services that book well",
        art: "services",
        tips: [
            {
                title: "Name it the way clients ask for it",
                text: "“Gel manicure” is easier to find than “Nails package A”.",
                fields: ["service_name"],
            },
            {
                title: "Time it from greeting to goodbye",
                text: "Include washing and drying. Use prep and cleanup time for setting up the station.",
                fields: ["duration_minutes", "buffer_before_minutes", "buffer_after_minutes"],
            },
            {
                title: "Deposits for long or costly services",
                text: "A deposit keeps big appointments from turning into no-shows.",
                fields: ["price", "deposit_amount"],
            },
            {
                title: "One line on what is included",
                text: "Clients choose faster and ask fewer questions.",
                fields: ["service_description"],
            },
        ],
    },
    teamMember: {
        id: "team-form",
        heading: "Set each person up once",
        art: "team",
        tips: [
            {
                title: "An email they check",
                text: "Their new-booking alerts go there.",
                fields: ["staff_name", "staff_email", "staff_phone"],
            },
            {
                title: "Pick only what they do",
                text: "Clients can then only book them for those services. Leave all unselected if they do everything.",
                fields: ["skills"],
            },
            {
                title: "Their own hours, if different",
                text: "Part-timers can have their own hours here; everyone else follows the business hours.",
                fields: ["hours-open", "hours-close", "hours-break", "hours-day"],
            },
        ],
    },
    profile: {
        id: "settings-profile",
        heading: "What clients see first",
        art: "profile",
        tips: profile,
    },
    bookingRules: {
        id: "booking-rules",
        heading: "Rules that protect your time",
        art: "rules",
        tips: [
            {
                title: "Give yourself some notice",
                text: "An hour or two of minimum notice stops surprise bookings for the next ten minutes.",
                fields: ["min_notice_minutes", "slot_interval_minutes", "max_advance_days", "late_arrival_grace_minutes"],
            },
            {
                title: "Deposits cut no-shows",
                text: "Even 20 to 30% is enough for most salons. Unpaid bookings are released after the hold time.",
                fields: ["deposit_required", "deposit_percentage", "hold_minutes", "refund_deposit", "cancellation_fee_percentage"],
            },
            {
                title: "Two reminders work best",
                text: "One the day before and one a couple of hours ahead, for example “24, 2”.",
                fields: ["reminder_hours", "follow_up_hours", "quiet_hours"],
            },
            {
                title: "Write the policy in plain words",
                text: "Clients read it before they book, so keep it to a few short lines.",
                fields: ["policy_notes", "cancellation_window_hours", "reschedule_window_hours", "max_reschedules"],
            },
        ],
    },
    bookingLink: {
        id: "booking-link",
        heading: "Get your link seen",
        art: "share",
        tips: [
            {
                title: "Put it where clients already are",
                text: "Your Instagram bio, WhatsApp Business profile and Google listing.",
            },
            {
                title: "Short and easy to say",
                text: "Your business name, without dates or numbers, so it is easy to type from memory.",
                fields: ["slug"],
            },
            {
                title: "Track what works",
                text: "Add ?source=instagram (or tiktok, google) to see where bookings come from in Analytics.",
            },
        ],
    },
    plan: {
        id: "plan-picker",
        heading: "Picking the right plan",
        art: "plan",
        tips: [
            {
                title: "Count branches and the people who take clients",
                text: "That is all each plan is sized on. Every feature comes with every plan.",
            },
            {
                title: "Start small, move up any time",
                text: "When you switch plans, the days you have not used carry over.",
            },
            {
                title: "Paid monthly by M-Pesa",
                text: "No card needed. You pay each month from your phone.",
            },
        ],
    },
};
