import { useEffect, useRef, useState } from "react";
import { FormTips } from "../components/FormTips";
import { TIPS } from "../lib/formTips";
import { Link, useNavigate, useSearchParams } from "react-router";
import { ArrowLeft, ArrowRight, LogOut } from "lucide-react";
import { Logo } from "../components/Brand";
import { PayPanel } from "../components/PayPanel";
import { PlanCards } from "../components/PlanCards";
import { PageLoading } from "../components/ui";
import { useAuth } from "../context/auth-context";
import { getSubscription, startTrial } from "../lib/api/billing";
import { claimPendingEarlyAccess } from "../lib/earlyAccess";
import { handleApiError } from "../lib/api/handleErrors";
import { daysUntil, formatDate, formatKes, usePlans } from "../lib/plans";
import { usePageMeta } from "../lib/usePageMeta";
import type { BillingSummary, PlanCode } from "../types/billing";

const PLAN_CODES = ["basic", "standard", "premium"];

function Heading({ billing }: { billing: BillingSummary }) {
    if (billing.state === "early_access") {
        return (
            <>
                <h1>
                    Early <em>access.</em>
                </h1>
                <p>
                    You have every Velora feature with nothing to pay
                    {billing.early_access_until ? `, until ${formatDate(billing.early_access_until)}` : ""}. You can still
                    choose a plan for when it ends.
                </p>
            </>
        );
    }
    if (billing.state === "trial") {
        const left = daysUntil(billing.trial_until);
        return (
            <>
                <h1>
                    Your free <em>week.</em>
                </h1>
                <p>
                    You are trying <strong>{billing.plan?.name}</strong>, with {left === 1 ? "1 day" : `${left} days`} left.
                    Pay now to keep your workspace open; your paid month starts when the free days end.
                </p>
            </>
        );
    }
    if (billing.state === "active" || billing.state === "grace") {
        return (
            <>
                <h1>
                    Your <em>plan.</em>
                </h1>
                <p>
                    You are on <strong>{billing.plan?.name}</strong>
                    {billing.state === "active"
                        ? `, paid until ${formatDate(billing.paid_until)}.`
                        : `. It ended on ${formatDate(billing.paid_until)}; renew now to keep your workspace open.`}{" "}
                    Pay for another month, or switch plans. Unused days carry over.
                </p>
            </>
        );
    }
    if (billing.state === "expired") {
        return (
            <>
                <h1>
                    Time to <em>pay.</em>
                </h1>
                <p>
                    {billing.trial_until && !billing.paid_until
                        ? "Your free week has ended. Pay to open your workspace again."
                        : "Your plan has ended. Renew to open your workspace again."}{" "}
                    Your businesses, bookings and clients are all still here.
                </p>
            </>
        );
    }
    return (
        <>
            <h1>
                Choose your <em>plan.</em>
            </h1>
            <p>Pick the plan that fits how many businesses and team members you run. You pay by M-Pesa, monthly.</p>
        </>
    );
}

/**
 * The plan step before the workspace (/onboarding/plan), also reachable as /billing.
 * A new owner must choose a plan here; paying can be skipped once for a free week.
 */
function PlanPage() {
    const navigate = useNavigate();
    const { logout } = useAuth();
    const [searchParams] = useSearchParams();
    const plans = usePlans();

    const [billing, setBilling] = useState<BillingSummary | null>(null);
    const [loadError, setLoadError] = useState("");
    const initialPlan = searchParams.get("plan") || "";
    const [selected, setSelected] = useState<PlanCode | null>(
        PLAN_CODES.includes(initialPlan) ? (initialPlan as PlanCode) : null,
    );
    const [skipping, setSkipping] = useState(false);
    const [skipError, setSkipError] = useState("");
    const payArea = useRef<HTMLDivElement>(null);

    usePageMeta(billing?.has_access ? "Your plan" : "Choose your plan");

    useEffect(() => {
        let active = true;
        // Signed up through an early access link: nothing to choose or pay.
        claimPendingEarlyAccess()
            .then((claimed) => claimed || getSubscription())
            .then((data) => {
                if (!active) return;
                if (data.state === "early_access" && !data.businesses) {
                    navigate("/onboarding/business", { replace: true });
                    return;
                }
                setBilling(data);
                setSelected((s) => s || (data.plan?.code ?? null));
            })
            .catch((err) => active && setLoadError(handleApiError(err).message));
        return () => {
            active = false;
        };
    }, [navigate]);

    const choose = (code: PlanCode) => {
        setSelected(code);
        setSkipError("");
        window.setTimeout(() => payArea.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
    };

    const workspacePath = (b: BillingSummary) => (b.businesses > 0 ? "/businesses" : "/onboarding/business");

    const skip = async () => {
        if (!selected || skipping) return;
        setSkipping(true);
        setSkipError("");
        try {
            const updated = await startTrial(selected);
            navigate(workspacePath(updated), { replace: true });
        } catch (err) {
            setSkipError(handleApiError(err).message);
            setSkipping(false);
        }
    };

    if (loadError && !billing) {
        return (
            <div className="plan-gate-error" role="alert">
                <p>{loadError}</p>
                <button type="button" onClick={() => window.location.reload()}>Try again</button>
            </div>
        );
    }
    if (!billing) return <PageLoading label="Loading plans..." />;

    const plan = plans.find((p) => p.code === selected);
    const offerPrice = plans.find((p) => p.first_month_price != null)?.first_month_price ?? 350;

    return (
        <div className="plan-page">
            <nav className="plan-top" aria-label="Velora">
                <Link to="/" className="plan-logo" aria-label="Velora home">
                    <Logo />
                </Link>
                <div className="plan-top-actions">
                    {billing.has_access && (
                        <Link to="/businesses" className="plan-back">
                            <ArrowLeft size={16} aria-hidden="true" /> Back to your businesses
                        </Link>
                    )}
                    <button
                        type="button"
                        className="plan-logout"
                        onClick={async () => {
                            await logout();
                            navigate("/login", { replace: true });
                        }}
                    >
                        <LogOut size={15} aria-hidden="true" /> Log out
                    </button>
                </div>
            </nav>

            <main className="plan-main">
                <header className="plan-intro">
                    <span className="section-eyebrow">VELORA PLANS</span>
                    <Heading billing={billing} />
                    {billing.offer_available && (
                        <p className="pricing-offer">
                            <strong>Welcome offer:</strong> your first month of Standard or Premium is {formatKes(offerPrice)}.
                        </p>
                    )}
                </header>

                <PlanCards
                    plans={plans}
                    offer={billing.offer_available}
                    selected={selected}
                    current={billing.has_access ? billing.plan?.code : null}
                    action={(p) => (
                        <button
                            type="button"
                            className={`plan-button ${selected === p.code ? "is-primary" : ""}`}
                            aria-pressed={selected === p.code}
                            onClick={() => choose(p.code)}
                        >
                            {selected === p.code ? "Selected" : billing.has_access && billing.plan?.code === p.code ? "Renew" : `Choose ${p.name}`}
                        </button>
                    )}
                />

                <FormTips set={TIPS.plan} />

                {plan && (
                    <div className="plan-pay-area" ref={payArea}>
                        <PayPanel
                            plan={plan}
                            billing={billing}
                            onPaid={setBilling}
                            paidAction={
                                <button type="button" className="plan-button is-primary" onClick={() => navigate(workspacePath(billing), { replace: true })}>
                                    {billing.businesses > 0 ? "Go to your businesses" : "Set up your business"}{" "}
                                    <ArrowRight size={16} aria-hidden="true" />
                                </button>
                            }
                            footer={
                                billing.trial_available && (
                                    <div className="plan-skip">
                                        <button type="button" onClick={skip} disabled={skipping}>
                                            {skipping ? "Opening your workspace…" : "Skip for now"}
                                        </button>
                                        <span>
                                            Try {plan.name} free for {billing.trial_days} days and pay from your workspace later.
                                        </span>
                                        {skipError && <span className="plan-error">{skipError}</span>}
                                    </div>
                                )
                            }
                        />
                    </div>
                )}
            </main>
        </div>
    );
}

export default PlanPage;
