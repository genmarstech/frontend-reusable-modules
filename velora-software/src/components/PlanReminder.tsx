import { Link } from "react-router";
import { CalendarClock } from "lucide-react";
import { useBilling } from "../context/billing-context";
import { planNotice } from "../lib/plans";

/**
 * The reminder to choose or pay for a plan, at the top of the workspace (see
 * planNotice for when). It reads the billing the workspace already holds, so it
 * disappears by itself once a payment goes through.
 */
export function PlanReminder({ payTo }: { payTo: string }) {
    const { billing } = useBilling();
    const notice = planNotice(billing);
    if (!notice) return null;
    return (
        <div className={`plan-reminder ${notice.urgent ? "is-urgent" : ""}`} role="status">
            <CalendarClock size={18} aria-hidden="true" />
            <p>{notice.text}</p>
            <Link to={payTo}>{notice.action}</Link>
        </div>
    );
}

/** The same notice as a card, for the Overview page. */
export function PlanCard({ payTo }: { payTo: string }) {
    const { billing } = useBilling();
    const notice = planNotice(billing);
    if (!notice) return null;
    return (
        <section className={`plan-overview-card ${notice.urgent ? "is-urgent" : ""}`} aria-label="Your plan">
            <span className="plan-overview-icon" aria-hidden="true">
                <CalendarClock size={22} />
            </span>
            <div>
                <strong>{notice.title}</strong>
                <p>{notice.text}</p>
            </div>
            <Link to={payTo} className="v-btn">
                {notice.action}
            </Link>
        </section>
    );
}
