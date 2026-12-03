import { useEffect, useState } from "react";
import { getPlans } from "./api/billing";
import type { BillingSummary, Plan } from "../types/billing";

/**
 * The tiers as the server had them when this was written (backend billing/plans.py).
 * Only a first paint and a fallback for when the API cannot be reached: the Pricing page
 * replaces them with GET billing/plans/, and what an owner is charged always comes from
 * the server.
 */
export const FALLBACK_PLANS: Plan[] = [
    { code: "basic", name: "Basic", price: 400, max_businesses: 2, max_staff_per_business: 5, first_month_price: null, max_work_photos_per_business: 30 },
    { code: "standard", name: "Standard", price: 750, max_businesses: 5, max_staff_per_business: 15, first_month_price: 350, max_work_photos_per_business: 60 },
    { code: "premium", name: "Premium", price: 1000, max_businesses: 10, max_staff_per_business: 30, first_month_price: 350, max_work_photos_per_business: 120 },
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

// A paid plan starts being mentioned this many days before it ends.
const RENEW_NOTICE_DAYS = 5;

const dayCount = (n: number) => (n === 1 ? "1 day" : `${n} days`);

export interface PlanNotice {
    title: string;
    text: string;
    action: string;
    urgent: boolean;
}

/**
 * What the workspace should say about the owner's plan, or null when there is nothing
 * to say. One answer for the banner, the notifications bell and the Overview card, so
 * they never disagree.
 */
export function planNotice(billing: BillingSummary | null): PlanNotice | null {
    if (!billing?.paywall || !billing.plan) return null;
    const plan = billing.plan.name;
    if (billing.state === "early_access") {
        // Nothing to say until it is about to end.
        const ends = billing.early_access_until ?? null;
        const left = ends ? daysUntil(ends) : Infinity;
        if (left > RENEW_NOTICE_DAYS) return null;
        return {
            title: "Your early access ends soon",
            text: `Your free early access ends on ${formatDate(ends)} (${dayCount(left)} left). Choose a plan to keep your workspace open after that.`,
            action: "Choose a plan",
            urgent: left <= 2,
        };
    }
    if (billing.complimentary && billing.state === "active") {
        const left = daysUntil(billing.paid_until);
        return {
            title: "Choose your Velora plan",
            text: `You haven't picked a plan yet. Your workspace is free until ${formatDate(billing.paid_until)} (${dayCount(left)} left) on ${plan}, which fits what you run today. Choose a plan and pay to keep it open after that.`,
            action: "Choose a plan",
            urgent: left <= RENEW_NOTICE_DAYS,
        };
    }
    if (billing.state === "trial") {
        const left = daysUntil(billing.trial_until);
        return {
            title: "Your free week",
            text: left > 0
                ? `You're on a free week of ${plan}: ${dayCount(left)} left. Pay to keep your workspace open after ${formatDate(billing.trial_until)}.`
                : `Your free week of ${plan} ends today. Pay to keep your workspace open.`,
            action: "Pay now",
            urgent: left <= 2,
        };
    }
    if (billing.state === "grace") {
        return {
            title: "Your plan has ended",
            text: `Your ${plan} plan ended on ${formatDate(billing.paid_until)}. Renew now; your workspace closes in a few days.`,
            action: "Renew now",
            urgent: true,
        };
    }
    if (billing.state === "active" && daysUntil(billing.paid_until) <= RENEW_NOTICE_DAYS) {
        return {
            title: "Your plan ends soon",
            text: `Your ${plan} plan ends on ${formatDate(billing.paid_until)}. Renew so nothing stops.`,
            action: "Renew",
            urgent: false,
        };
    }
    return null;
}
