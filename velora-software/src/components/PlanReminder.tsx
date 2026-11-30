import { Link } from "react-router";
import { CalendarClock } from "lucide-react";
import { useBilling } from "../context/billing-context";
import { daysUntil, formatDate } from "../lib/plans";

// A paid plan starts being mentioned this many days before it ends.
const RENEW_NOTICE_DAYS = 5;

const days = (n: number) => (n === 1 ? "1 day" : `${n} days`);

/**
 * The reminder to pay, at the top of the workspace: during the free week after
 * "Skip for now", in the last days of a paid month, and in the grace days after it.
 * It reads the billing the workspace already holds, so it disappears by itself once
 * a payment goes through.
 */
export function PlanReminder({ payTo }: { payTo: string }) {
    const { billing } = useBilling();
    if (!billing?.paywall || !billing.plan) return null;

    let text = "";
    let action = "Pay now";
    if (billing.state === "trial") {
        const left = daysUntil(billing.trial_until);
        text = left > 0
            ? `You're on a free week of ${billing.plan.name}: ${days(left)} left. Pay to keep your workspace open after ${formatDate(billing.trial_until)}.`
            : `Your free week of ${billing.plan.name} ends today. Pay to keep your workspace open.`;
    } else if (billing.state === "grace") {
        text = `Your ${billing.plan.name} plan ended on ${formatDate(billing.paid_until)}. Renew now; your workspace closes in a few days.`;
        action = "Renew now";
    } else if (billing.state === "active" && daysUntil(billing.paid_until) <= RENEW_NOTICE_DAYS) {
        text = `Your ${billing.plan.name} plan ends on ${formatDate(billing.paid_until)}. Renew so nothing stops.`;
        action = "Renew";
    } else {
        return null;
    }

    return (
        <div className={`plan-reminder ${billing.state === "grace" ? "is-urgent" : ""}`} role="status">
            <CalendarClock size={18} aria-hidden="true" />
            <p>{text}</p>
            <Link to={payTo}>{action}</Link>
        </div>
    );
}
