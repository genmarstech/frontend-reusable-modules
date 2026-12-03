export type PlanCode = "basic" | "standard" | "premium";

export interface Plan {
    code: PlanCode;
    name: string;
    /** KES per month. */
    price: number;
    max_businesses: number;
    max_staff_per_business: number;
    /** KES for a new owner's first month, or null when the plan has no offer. */
    first_month_price: number | null;
    /** Photos each business can show in "Our work" (older servers leave it out). */
    max_work_photos_per_business?: number;
}

/** "early_access": given by the Velora team, every feature and nothing to pay. */
export type SubscriptionState = "none" | "unpaid" | "trial" | "active" | "grace" | "expired" | "early_access";

export type PaymentStatus = "pending" | "paid" | "failed" | "cancelled" | "expired";

export interface Payment {
    id: number;
    plan: PlanCode;
    amount: number;
    is_first_month_offer: boolean;
    phone: string;
    status: PaymentStatus;
    /** What went wrong, in words for the owner. Empty while pending or paid. */
    message: string;
    receipt_number: string;
    created_at: string;
    paid_at: string | null;
}

export interface BillingSummary {
    /** False when the server runs without the paywall (local development). */
    paywall: boolean;
    state: SubscriptionState;
    has_access: boolean;
    plan: Plan | null;
    paid_until: string | null;
    /** End of the free days after "Skip for now", or null. */
    trial_until: string | null;
    /** Whether "Skip for now" is still on offer (once per owner). */
    trial_available: boolean;
    trial_days: number;
    offer_available: boolean;
    /** Free days on a plan picked for an owner from before the paywall: not chosen, not paid. */
    complimentary?: boolean;
    businesses: number;
    /** The owner's own number in M-Pesa form (2547...), or "". */
    phone: string;
    payments?: Payment[];
    /** Early access from the Velora team: every feature, nothing to pay. */
    early_access?: boolean;
    /** When early access ends, or null when it has no end date. */
    early_access_until?: string | null;
}

/** What the public page of an early access link is told about it. */
export interface EarlyAccessInvite {
    valid: boolean;
    /** "ok", or why it can't be used: not_found, revoked, expired, used_up. */
    code: string;
    detail: string;
    expires_at: string | null;
    /** Days of early access each owner gets from joining, or null for no end date. */
    access_days: number | null;
}

export interface Quote {
    plan: PlanCode;
    amount: number;
    is_first_month_offer: boolean;
    regular_price: number;
}

export interface PaymentWithBilling extends Payment {
    billing: BillingSummary;
}
