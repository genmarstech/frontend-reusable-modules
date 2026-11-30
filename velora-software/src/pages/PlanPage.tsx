import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import axios from "axios";
import { ArrowLeft, ArrowRight, CircleAlert, CircleCheck, LogOut, Smartphone } from "lucide-react";
import { Logo } from "../components/Brand";
import { PlanCards } from "../components/PlanCards";
import { PageLoading } from "../components/ui";
import { useAuth } from "../context/auth-context";
import { getPayment, getQuote, getSubscription, startCheckout } from "../lib/api/billing";
import { handleApiError } from "../lib/api/handleErrors";
import { formatKes, localPhone, usePlans } from "../lib/plans";
import { usePageMeta } from "../lib/usePageMeta";
import type { BillingSummary, Payment, Plan, PlanCode, Quote } from "../types/billing";

// While the prompt is on the phone the page asks for news this often. The server
// asks Safaricom itself when the callback is late, so polling is all the page does.
const POLL_MS = 3000;
// The server gives up after 3 minutes; the page stops asking a little later.
const GIVE_UP_MS = 4 * 60 * 1000;
const PENDING_KEY = "velora.pendingPayment";

const PLAN_CODES = ["basic", "standard", "premium"];

function rememberPending(id: number | null) {
    try {
        if (id) sessionStorage.setItem(PENDING_KEY, String(id));
        else sessionStorage.removeItem(PENDING_KEY);
    } catch {
        // Private mode or storage blocked: a refresh simply won't resume the wait.
    }
}

function recallPending(): number | null {
    try {
        const id = Number(sessionStorage.getItem(PENDING_KEY));
        return Number.isFinite(id) && id > 0 ? id : null;
    } catch {
        return null;
    }
}

function newRequestId(): string {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
    return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
        (Number(c) ^ (Math.random() * 16) >> (Number(c) / 4)).toString(16),
    );
}

const formatDate = (iso: string | null) =>
    iso ? new Date(iso).toLocaleDateString("en-KE", { day: "numeric", month: "long", year: "numeric" }) : "";

function Heading({ billing }: { billing: BillingSummary }) {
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
                    Your plan has <em>ended.</em>
                </h1>
                <p>Renew to open your workspace again. Your businesses, bookings and clients are all still here.</p>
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
    const [phone, setPhone] = useState("");
    const [quote, setQuote] = useState<Quote | null>(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [sending, setSending] = useState(false);
    const [payment, setPayment] = useState<Payment | null>(null);
    const payPanel = useRef<HTMLFormElement>(null);
    const startedAt = useRef<number>(0);

    usePageMeta(billing?.has_access ? "Your plan" : "Choose your plan");

    useEffect(() => {
        let active = true;
        getSubscription()
            .then((data) => {
                if (!active) return;
                setBilling(data);
                setPhone((p) => p || (data.phone ? localPhone(data.phone) : ""));
                setSelected((s) => s || (data.plan?.code ?? null));
            })
            .catch((err) => active && setLoadError(handleApiError(err).message));
        // A refresh while the prompt was open picks the wait back up.
        const pending = recallPending();
        if (pending) {
            startedAt.current = Date.now();
            getPayment(pending)
                .then((p) => active && setPayment(p))
                .catch(() => rememberPending(null));
        }
        return () => {
            active = false;
        };
    }, []);

    // The exact amount for this owner and this number, so the button never promises
    // a price the server will not charge (the first-month offer is once per number).
    const plan: Plan | undefined = plans.find((p) => p.code === selected);
    useEffect(() => {
        if (!selected) return;
        let active = true;
        const timer = window.setTimeout(() => {
            getQuote(selected, phone)
                .then((q) => active && setQuote(q))
                .catch(() => active && setQuote(null));
        }, 350);
        return () => {
            active = false;
            window.clearTimeout(timer);
        };
    }, [selected, phone]);

    // Wait for the payment to settle.
    const paymentId = payment?.id;
    const paymentStatus = payment?.status;
    useEffect(() => {
        if (!paymentId || paymentStatus !== "pending") return;
        let active = true;
        let timer = 0;
        const tick = async () => {
            try {
                const latest = await getPayment(paymentId);
                if (!active) return;
                setPayment(latest);
                if (latest.status !== "pending") {
                    rememberPending(null);
                    setBilling(latest.billing);
                    return;
                }
            } catch {
                // A dropped request while waiting is not a failed payment; ask again.
            }
            if (!active) return;
            if (Date.now() - startedAt.current > GIVE_UP_MS) {
                rememberPending(null);
                setPayment((p) => (p ? { ...p, status: "expired", message: "We didn't hear back from M-Pesa. If money left your account, your plan will switch on within a few minutes. Otherwise, try again." } : p));
                return;
            }
            timer = window.setTimeout(tick, POLL_MS);
        };
        timer = window.setTimeout(tick, POLL_MS);
        return () => {
            active = false;
            window.clearTimeout(timer);
        };
    }, [paymentId, paymentStatus]);

    const choose = (code: PlanCode) => {
        setSelected(code);
        setError("");
        setNotice("");
        window.setTimeout(() => payPanel.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
    };

    const pay = useCallback(
        async (e: FormEvent) => {
            e.preventDefault();
            if (!selected || sending) return;
            setError("");
            setNotice("");
            setSending(true);
            const payload = {
                plan: selected,
                phone,
                request_id: newRequestId(),
                expected_amount: quote?.plan === selected ? quote.amount : undefined,
            };
            // One retry with the same request_id if the connection drops: the server
            // returns the first attempt instead of ringing the phone twice.
            for (let attempt = 0; attempt < 2; attempt++) {
                try {
                    const started = await startCheckout(payload);
                    startedAt.current = Date.now();
                    rememberPending(started.id);
                    setPayment(started);
                    break;
                } catch (err) {
                    if (axios.isAxiosError(err) && !err.response && attempt === 0) continue;
                    const data = (axios.isAxiosError(err) ? err.response?.data : null) as
                        | { code?: string; amount?: number; is_first_month_offer?: boolean; payment?: Payment }
                        | null;
                    if (data?.code === "payment_in_progress" && data.payment) {
                        startedAt.current = Date.now();
                        rememberPending(data.payment.id);
                        setPayment(data.payment);
                    } else if (data?.code === "price_changed" && typeof data.amount === "number") {
                        setQuote({ plan: selected, amount: data.amount, is_first_month_offer: Boolean(data.is_first_month_offer), regular_price: plan?.price ?? data.amount });
                        setNotice(handleApiError(err).message + " Press Pay again to continue.");
                    } else {
                        setError(handleApiError(err).message);
                    }
                    break;
                }
            }
            setSending(false);
        },
        [selected, sending, phone, quote, plan],
    );

    const tryAgain = () => {
        rememberPending(null);
        setPayment(null);
        setError("");
    };

    const goToWorkspace = () => navigate(billing && billing.businesses > 0 ? "/businesses" : "/onboarding/business", { replace: true });

    if (loadError && !billing) {
        return (
            <div className="plan-gate-error" role="alert">
                <p>{loadError}</p>
                <button type="button" onClick={() => window.location.reload()}>Try again</button>
            </div>
        );
    }
    if (!billing) return <PageLoading label="Loading plans..." />;
    if (!billing.paywall && !payment) {
        // A server without the paywall (local development) has nothing to sell.
        return <PageLoading label="Opening your workspace..." />;
    }

    const amount = quote && quote.plan === selected ? quote.amount : plan ? (billing.offer_available && plan.first_month_price != null ? plan.first_month_price : plan.price) : 0;
    const isOffer = quote && quote.plan === selected ? quote.is_first_month_offer : Boolean(billing.offer_available && plan?.first_month_price != null);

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

            {payment?.status === "paid" ? (
                <section className="plan-result is-paid" role="status">
                    <CircleCheck size={46} strokeWidth={1.6} aria-hidden="true" />
                    <h1>
                        You're all <em>set.</em>
                    </h1>
                    <p>
                        We received {formatKes(payment.amount)} for {plans.find((p) => p.code === payment.plan)?.name || "your plan"}.
                        {billing.paid_until && ` Your plan runs until ${formatDate(billing.paid_until)}.`}
                    </p>
                    {payment.receipt_number && <p className="plan-receipt">M-Pesa receipt {payment.receipt_number}</p>}
                    <button type="button" className="plan-button is-primary" onClick={goToWorkspace}>
                        {billing.businesses > 0 ? "Go to your businesses" : "Set up your business"} <ArrowRight size={16} aria-hidden="true" />
                    </button>
                </section>
            ) : payment && payment.status === "pending" ? (
                <section className="plan-result is-waiting" role="status" aria-live="polite">
                    <span className="plan-phone" aria-hidden="true">
                        <Smartphone size={38} strokeWidth={1.5} />
                    </span>
                    <h1>
                        Check your <em>phone.</em>
                    </h1>
                    <p>
                        We sent a request for {formatKes(payment.amount)} to {localPhone(payment.phone)}. Enter your M-Pesa
                        PIN to pay. This page updates by itself.
                    </p>
                    <span className="plan-spinner" aria-hidden="true" />
                    <p className="plan-small">No prompt? Check the number and that your phone is on, then wait a moment.</p>
                </section>
            ) : (
                <main className="plan-main">
                    <header className="plan-intro">
                        <span className="section-eyebrow">VELORA PLANS</span>
                        <Heading billing={billing} />
                        {billing.offer_available && (
                            <p className="pricing-offer">
                                <strong>Welcome offer:</strong> your first month of Standard or Premium is{" "}
                                {formatKes(plans.find((p) => p.first_month_price != null)?.first_month_price ?? 350)}.
                            </p>
                        )}
                    </header>

                    {payment && (
                        <div className="plan-alert" role="alert">
                            <CircleAlert size={18} aria-hidden="true" />
                            <p>{payment.message || "The payment did not go through."}</p>
                            <button type="button" onClick={tryAgain}>Dismiss</button>
                        </div>
                    )}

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

                    {plan && (
                        <form className="plan-pay" ref={payPanel} onSubmit={pay}>
                            <div>
                                <h2>Pay for {plan.name} with M-Pesa</h2>
                                <p>
                                    {isOffer
                                        ? `${formatKes(amount)} for your first month, then ${formatKes(plan.price)} a month.`
                                        : `${formatKes(amount)} for 30 days.`}
                                    {billing.has_access && billing.plan?.code !== plan.code && " Your new plan starts today, with your unused days carried over."}
                                    {billing.businesses > plan.max_businesses &&
                                        ` You run ${billing.businesses} businesses; ${plan.name} holds ${plan.max_businesses}, so you won't be able to add more.`}
                                </p>
                            </div>
                            <label className="plan-field">
                                <span>M-Pesa number</span>
                                <input
                                    type="tel"
                                    inputMode="tel"
                                    autoComplete="tel"
                                    placeholder="0712 345 678"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    required
                                />
                            </label>
                            {notice && <p className="plan-notice">{notice}</p>}
                            {error && (
                                <p className="plan-error" role="alert">
                                    {error}
                                </p>
                            )}
                            <button type="submit" className="plan-button is-primary is-wide" disabled={sending || !phone.trim()}>
                                {sending ? "Sending the prompt…" : `Pay ${formatKes(amount)}`}
                            </button>
                            <p className="plan-small">A payment prompt will appear on this phone. Nothing is charged until you enter your PIN.</p>
                        </form>
                    )}
                </main>
            )}
        </div>
    );
}

export default PlanPage;
