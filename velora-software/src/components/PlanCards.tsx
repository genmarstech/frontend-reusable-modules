import type { ReactNode } from "react";
import { Check } from "lucide-react";
import type { Plan } from "../types/billing";
import { formatKes, PLAN_FOR, POPULAR_PLAN } from "../lib/plans";

/**
 * What every plan includes. Plans differ only in how many businesses and team members
 * they hold, which is what the server enforces. Only list what Velora does today
 * (BRAND.md): reminders, not "SMS reminders".
 */
const EVERY_PLAN = [
    "Your own booking link for each business",
    "Booking confirmations and reminders by email",
    "Client records, waitlist and analytics",
];

function planLimits(plan: Plan): string[] {
    const businesses = plan.max_businesses === 1 ? "1 business" : `Up to ${plan.max_businesses} businesses`;
    const lines = [businesses, `Up to ${plan.max_staff_per_business} team members per business`];
    if (plan.max_work_photos_per_business) lines.push(`${plan.max_work_photos_per_business} work photos on each booking page`);
    return lines;
}

/**
 * The three tiers side by side, for the public Pricing page and the plan picker.
 * ``offer`` shows the first-month price where a plan has one; ``action`` renders each
 * card's button.
 */
export function PlanCards({
    plans,
    offer,
    selected,
    current,
    action,
}: {
    plans: Plan[];
    offer: boolean;
    selected?: string | null;
    /** The plan the owner is already on, marked as such. */
    current?: string | null;
    action: (plan: Plan) => ReactNode;
}) {
    return (
        <ul className="plan-cards">
            {plans.map((plan) => {
                const firstMonth = offer && plan.first_month_price != null ? plan.first_month_price : null;
                const classes = [
                    "plan-card",
                    plan.code === POPULAR_PLAN ? "is-popular" : "",
                    selected === plan.code ? "is-selected" : "",
                ].join(" ");
                return (
                    <li key={plan.code} className={classes}>
                        {plan.code === POPULAR_PLAN && <span className="plan-badge">Most popular</span>}
                        {current === plan.code && <span className="plan-badge is-current">Your plan</span>}
                        <h3>{plan.name}</h3>
                        <p className="plan-for">{PLAN_FOR[plan.code]}</p>
                        <p className="plan-price">
                            {firstMonth != null ? (
                                <>
                                    <strong>{formatKes(firstMonth)}</strong>
                                    <span>first month</span>
                                </>
                            ) : (
                                <>
                                    <strong>{formatKes(plan.price)}</strong>
                                    <span>/ month</span>
                                </>
                            )}
                        </p>
                        <p className="plan-then">
                            {firstMonth != null ? `Then ${formatKes(plan.price)} a month` : "Paid monthly by M-Pesa"}
                        </p>
                        <ul className="plan-features">
                            {[...planLimits(plan), ...EVERY_PLAN].map((line, i) => (
                                <li key={line} className={i < 2 ? "is-limit" : ""}>
                                    <Check size={16} strokeWidth={2.4} aria-hidden="true" />
                                    {line}
                                </li>
                            ))}
                        </ul>
                        <div className="plan-action">{action(plan)}</div>
                    </li>
                );
            })}
        </ul>
    );
}
