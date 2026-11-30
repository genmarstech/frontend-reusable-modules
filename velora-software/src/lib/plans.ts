import { useEffect, useState } from "react";
import { getPlans } from "./api/billing";
import type { Plan } from "../types/billing";

/**
 * The tiers as the server had them when this was written (backend billing/plans.py).
 * Only a first paint and a fallback for when the API cannot be reached: the Pricing page
 * replaces them with GET billing/plans/, and what an owner is charged always comes from
 * the server.
 */
export const FALLBACK_PLANS: Plan[] = [
    { code: "basic", name: "Basic", price: 400, max_businesses: 2, max_staff_per_business: 5, first_month_price: null },
    { code: "standard", name: "Standard", price: 750, max_businesses: 5, max_staff_per_business: 15, first_month_price: 350 },
    { code: "premium", name: "Premium", price: 1000, max_businesses: 10, max_staff_per_business: 30, first_month_price: 350 },
];

/** One line on who each plan suits, from the pricing doc. */
export const PLAN_FOR: Record<string, string> = {
    basic: "A single salon or a small second branch",
    standard: "A growing salon group",
    premium: "Multi-branch owners and spas",
};

/** The plan the page highlights. */
export const POPULAR_PLAN = "standard";

export const formatKes = (amount: number) => `KES ${amount.toLocaleString("en-KE")}`;

export const formatDate = (iso: string | null) =>
    iso ? new Date(iso).toLocaleDateString("en-KE", { day: "numeric", month: "long", year: "numeric" }) : "";

/** Whole days from now until ``iso`` (0 when it has passed). */
export const daysUntil = (iso: string | null) =>
    iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000)) : 0;

export function usePlans(): Plan[] {
    const [plans, setPlans] = useState<Plan[]>(FALLBACK_PLANS);
    useEffect(() => {
        let active = true;
        getPlans()
            .then((data) => active && data.plans?.length && setPlans(data.plans))
            .catch(() => undefined);
        return () => {
            active = false;
        };
    }, []);
    return plans;
}

/** "0712 345 678" for a number stored as 254712345678. */
export function localPhone(msisdn: string): string {
    const digits = msisdn.replace(/\D/g, "");
    if (digits.length === 12 && digits.startsWith("254")) {
        const local = `0${digits.slice(3)}`;
        return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
    }
    return msisdn;
}
