import { Link } from "react-router";
import { ArrowRight, Smartphone } from "lucide-react";
import { PlanCards } from "../../components/PlanCards";
import { formatKes, usePlans } from "../../lib/plans";
import { usePageMeta } from "../../lib/usePageMeta";
import { FinalCta, PageIntro } from "./parts";

const QUESTIONS = [
    {
        q: "How do I pay?",
        a: "With M-Pesa. When you choose a plan, a payment prompt arrives on your phone. Enter your M-Pesa PIN and your workspace opens straight away. No card needed.",
    },
    {
        q: "What is the first-month offer?",
        a: "New business owners pay KES 350 for their first month of Standard or Premium. From the second month it is the regular price. The offer is once per owner.",
    },
    {
        q: "What happens at the end of the month?",
        a: "You pay for the next month from the Plan page in your workspace. If you are a few days late, everything keeps working for 3 days while you renew. Your clients can always book.",
    },
    {
        q: "Can I change plans?",
        a: "Yes, any time. A new plan starts the day you pay, and the days left on your old plan are added on at their value, so nothing you paid for is lost.",
    },
    {
        q: "What counts as a business?",
        a: "Each salon, barbershop, spa or branch with its own booking link, services, team and opening hours. Two branches of the same salon are two businesses.",
    },
];

function Pricing() {
    usePageMeta(
        "Pricing",
        "Velora plans from KES 400 a month, paid by M-Pesa. New owners get their first month of Standard or Premium for KES 350.",
    );
    const plans = usePlans();
    const offerPrice = plans.find((p) => p.first_month_price != null)?.first_month_price;

    return (
        <>
            <PageIntro
                eyebrow="PRICING"
                title="Simple prices,"
                accent="for every size of business."
                text="Pick the plan that fits how many businesses and team members you run. Every plan has every feature."
            />

            <section className="pricing-section">
                {offerPrice != null && (
                    <p className="pricing-offer">
                        <strong>New to Velora?</strong> Your first month of Standard or Premium is {formatKes(offerPrice)}.
                    </p>
                )}

                <PlanCards
                    plans={plans}
                    offer
                    action={(plan) => (
                        <Link
                            to={`/register?plan=${plan.code}`}
                            className={`plan-button ${plan.code === "standard" ? "is-primary" : ""}`}
                        >
                            Start with {plan.name} <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                    )}
                />

                <p className="pricing-mpesa">
                    <Smartphone size={18} aria-hidden="true" />
                    Prices are in Kenyan shillings, per month, paid by M-Pesa.
                </p>

                <div className="pricing-faq">
                    <h2>Questions, answered</h2>
                    <dl>
                        {QUESTIONS.map(({ q, a }) => (
                            <div key={q}>
                                <dt>{q}</dt>
                                <dd>{a}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </section>

            <FinalCta />
        </>
    );
}

export default Pricing;
