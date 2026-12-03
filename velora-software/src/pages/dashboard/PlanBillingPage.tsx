import { useState } from "react";
import { PayPanel } from "../../components/PayPanel";
import { PlanCards } from "../../components/PlanCards";
import { PageHeader, Section } from "../../components/ui";
import { useBilling } from "../../context/billing-context";
import { daysUntil, formatDate, formatKes, localPhone, usePlans } from "../../lib/plans";
import { usePageMeta } from "../../lib/usePageMeta";
import type { BillingSummary, PlanCode } from "../../types/billing";
import { useDashboard } from "./dashboard-context";

const STATUS: Record<string, string> = {
    pending: "Waiting",
    paid: "Paid",
    failed: "Failed",
    cancelled: "Cancelled",
    expired: "No answer",
};

function standing(billing: BillingSummary): string {
    const plan = billing.plan?.name || "No plan";
    switch (billing.state) {
        case "early_access":
            return billing.early_access_until
                ? `Early access: every feature, nothing to pay, until ${formatDate(billing.early_access_until)}. You can choose a plan for after that.`
                : "Early access: every feature, nothing to pay, with no end date.";
        case "trial":
            return `${plan}, free until ${formatDate(billing.trial_until)} (${daysUntil(billing.trial_until)} days left). Not paid yet.`;
        case "active":
            return `${plan}, paid until ${formatDate(billing.paid_until)}.`;
        case "grace":
            return `${plan} ended on ${formatDate(billing.paid_until)}. Renew to keep your workspace open.`;
        default:
            return `${plan}. Not paid.`;
    }
}

/** Plan & billing, inside the workspace: see the plan, pay or renew, switch plans. */
function PlanBillingPage() {
    const { business } = useDashboard();
    const { billing, refreshBilling } = useBilling();
    const plans = usePlans();
    const [selected, setSelected] = useState<PlanCode | null>(billing?.plan?.code ?? null);
    usePageMeta(`Plan & billing · ${business.business_name}`);

    if (!billing) return null;
    const plan = plans.find((p) => p.code === selected);
    const payments = billing.payments || [];

    return (
        <>
            <PageHeader title="Plan & billing" text={standing(billing)} />

            {/* Early access with no end date: there is nothing to pay or choose. */}
            {!(billing.state === "early_access" && !billing.early_access_until) && (
            <Section title="Choose a plan" text="One plan covers all your businesses. Pay by M-Pesa; unused days carry over when you switch.">
                <PlanCards
                    plans={plans}
                    offer={billing.offer_available}
                    selected={selected}
                    current={billing.plan?.code}
                    action={(p) => (
                        <button
                            type="button"
                            className={`plan-button ${selected === p.code ? "is-primary" : ""}`}
                            aria-pressed={selected === p.code}
                            onClick={() => setSelected(p.code)}
                        >
                            {selected === p.code ? "Selected" : billing.plan?.code === p.code ? "Renew" : `Switch to ${p.name}`}
                        </button>
                    )}
                />
                {/* Paying refreshes the workspace's billing, so the reminder and this page update by themselves. */}
                {plan && <PayPanel key={plan.code} plan={plan} billing={billing} onPaid={() => refreshBilling()} />}
            </Section>
            )}

            {payments.length > 0 && (
                <Section title="Payments">
                    <div className="plan-history">
                        <table>
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Plan</th>
                                    <th>Amount</th>
                                    <th>Phone</th>
                                    <th>Status</th>
                                    <th>Receipt</th>
                                </tr>
                            </thead>
                            <tbody>
                                {payments.map((p) => (
                                    <tr key={p.id}>
                                        <td>{formatDate(p.created_at)}</td>
                                        <td>{plans.find((x) => x.code === p.plan)?.name || p.plan}</td>
                                        <td>{formatKes(p.amount)}</td>
                                        <td>{localPhone(p.phone)}</td>
                                        <td>{STATUS[p.status] || p.status}</td>
                                        <td>{p.receipt_number || "—"}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Section>
            )}
        </>
    );
}

export default PlanBillingPage;
