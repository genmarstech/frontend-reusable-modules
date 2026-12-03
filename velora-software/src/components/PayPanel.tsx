import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import axios from "axios";
import { CircleAlert, CircleCheck, Smartphone } from "lucide-react";
import { getPayment, getQuote, startCheckout } from "../lib/api/billing";
import { handleApiError } from "../lib/api/handleErrors";
import { formatDate, formatKes, localPhone } from "../lib/plans";
import type { BillingSummary, Payment, Plan, Quote } from "../types/billing";

// While the prompt is on the phone the panel asks for news this often. The server
// asks Safaricom itself when the callback is late, so polling is all the panel does.
const POLL_MS = 3000;
// The server gives up after 3 minutes; the panel stops asking a little later.
const GIVE_UP_MS = 4 * 60 * 1000;
const PENDING_KEY = "velora.pendingPayment";
const GAVE_UP =
    "We didn't hear back from M-Pesa. If money left your account, your plan will switch on within a few minutes. Otherwise, try again.";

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

/**
 * Pay for ``plan`` with an M-Pesa prompt, and wait for it to settle. Used on the plan
 * step before the workspace and on Plan & billing inside it.
 *
 * ``onPaid`` gets the owner's new billing, so the page around it updates by itself.
 */
export function PayPanel({
    plan,
    billing,
    onPaid,
    paidAction,
    footer,
}: {
    plan: Plan;
    billing: BillingSummary;
    onPaid: (billing: BillingSummary) => void;
    /** The button under "You're all set". */
    paidAction?: ReactNode;
    /** Shown under the Pay button, e.g. "Skip for now". */
    footer?: ReactNode;
}) {
    const [phone, setPhone] = useState(() => (billing.phone ? localPhone(billing.phone) : ""));
    const [quote, setQuote] = useState<Quote | null>(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [sending, setSending] = useState(false);
    const [payment, setPayment] = useState<Payment | null>(null);
    const [paidBilling, setPaidBilling] = useState<BillingSummary | null>(null);
    const startedAt = useRef<number>(0);
    const onPaidRef = useRef(onPaid);
    useEffect(() => {
        onPaidRef.current = onPaid;
    }, [onPaid]);

    // A refresh while the prompt was open picks the wait back up.
    useEffect(() => {
        const pending = recallPending();
        if (!pending) return;
        let active = true;
        startedAt.current = Date.now();
        getPayment(pending)
            .then((p) => {
                if (!active) return;
                setPayment(p);
                if (p.status === "paid") {
                    rememberPending(null);
                    setPaidBilling(p.billing);
                    onPaidRef.current(p.billing);
                }
            })
            .catch(() => rememberPending(null));
        return () => {
            active = false;
        };
    }, []);

    // The exact amount for this owner and this number, so the button never promises
    // a price the server will not charge (the first-month offer is once per number).
    useEffect(() => {
        let active = true;
        const timer = window.setTimeout(() => {
            getQuote(plan.code, phone)
                .then((q) => active && setQuote(q))
                .catch(() => active && setQuote(null));
        }, 350);
        return () => {
            active = false;
            window.clearTimeout(timer);
        };
    }, [plan.code, phone]);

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
                    if (latest.status === "paid") {
                        setPaidBilling(latest.billing);
                        onPaidRef.current(latest.billing);
                    }
                    return;
                }
            } catch {
                // A dropped request while waiting is not a failed payment; ask again.
            }
            if (!active) return;
            if (Date.now() - startedAt.current > GIVE_UP_MS) {
                rememberPending(null);
                setPayment((p) => (p ? { ...p, status: "expired", message: GAVE_UP } : p));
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

    const pay = async (e: FormEvent) => {
        e.preventDefault();
        if (sending) return;
        setError("");
        setNotice("");
        setPayment(null);
        setSending(true);
        const payload = {
            plan: plan.code,
            phone,
            request_id: newRequestId(),
            expected_amount: quote?.plan === plan.code ? quote.amount : undefined,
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
                    setQuote({ plan: plan.code, amount: data.amount, is_first_month_offer: Boolean(data.is_first_month_offer), regular_price: plan.price });
                    setNotice(`${handleApiError(err).message} Press Pay again to continue.`);
                } else {
                    setError(handleApiError(err).message);
                }
                break;
            }
        }
        setSending(false);
    };

    if (payment?.status === "paid") {
        const until = (paidBilling || billing).paid_until;
        return (
            <section className="plan-result is-paid" role="status">
                <CircleCheck size={46} strokeWidth={1.6} aria-hidden="true" />
                <h2>
                    You're all <em>set.</em>
                </h2>
                <p>
                    We received {formatKes(payment.amount)} for {plan.code === payment.plan ? plan.name : "your plan"}.
                    {until && ` Your plan runs until ${formatDate(until)}.`}
                </p>
                {payment.receipt_number && <p className="plan-receipt">M-Pesa receipt {payment.receipt_number}</p>}
                {paidAction}
            </section>
        );
    }

    if (payment?.status === "pending") {
        return (
            <section className="plan-result is-waiting" role="status" aria-live="polite">
                <span className="plan-phone" aria-hidden="true">
                    <Smartphone size={38} strokeWidth={1.5} />
                </span>
                <h2>
                    Check your <em>phone.</em>
                </h2>
                <p>
                    We sent a request for {formatKes(payment.amount)} to {localPhone(payment.phone)}. Enter your
                    M&#8209;Pesa PIN to pay. This page updates by itself.
                </p>
                <span className="plan-spinner" aria-hidden="true" />
                <p className="plan-small">No prompt? Check the number and that your phone is on, then wait a moment.</p>
            </section>
        );
    }

    const amount = quote?.plan === plan.code
        ? quote.amount
        : billing.offer_available && plan.first_month_price != null ? plan.first_month_price : plan.price;
    const isOffer = quote?.plan === plan.code ? quote.is_first_month_offer : Boolean(billing.offer_available && plan.first_month_price != null);
    const paying = billing.state === "active" || billing.state === "grace";

    return (
        <form className="plan-pay" onSubmit={pay}>
            {payment && (
                <div className="plan-alert" role="alert">
                    <CircleAlert size={18} aria-hidden="true" />
                    <p>{payment.message || "The payment did not go through."}</p>
                </div>
            )}
            <div>
                <h2>Pay for {plan.name} with M-Pesa</h2>
                <p>
                    {isOffer
                        ? `${formatKes(amount)} for your first month, then ${formatKes(plan.price)} a month.`
                        : `${formatKes(amount)} for 30 days.`}
                    {billing.state === "trial" && " Your paid month starts when your free days end."}
                    {billing.state === "early_access" && " Your paid month starts when your early access ends."}
                    {paying && billing.plan?.code !== plan.code && " Your new plan starts today, with your unused days carried over."}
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
            {footer}
        </form>
    );
}
