import backendClient from "./axios";
import type { BillingSummary, EarlyAccessInvite, Payment, PaymentWithBilling, Plan, PlanCode, Quote } from "../../types/billing";

// ------------------------------------------------------------------
// Plans and M-Pesa payments (backend app "billing", docs/PAYMENTS.md)
// ------------------------------------------------------------------

export const getPlans = async (): Promise<{ plans: Plan[]; period_days: number; grace_days: number }> =>
    (await backendClient.get("billing/plans/")).data;

export const getSubscription = async (): Promise<BillingSummary> =>
    (await backendClient.get<BillingSummary>("billing/subscription/")).data;

export const getQuote = async (plan: PlanCode, phone: string): Promise<Quote> =>
    (await backendClient.get<Quote>("billing/quote/", { params: { plan, phone } })).data;

/** "Skip for now": the plan runs free for a few days, once per owner. */
export const startTrial = async (plan: PlanCode): Promise<BillingSummary> =>
    (await backendClient.post<BillingSummary>("billing/trial/", { plan })).data;

/** Whether an early access link still works (public). */
export const getEarlyAccessInvite = async (code: string): Promise<EarlyAccessInvite> =>
    (await backendClient.get<EarlyAccessInvite>(`billing/early-access/${encodeURIComponent(code)}/`)).data;

/** The signed-in owner joins early access with a link: every feature, nothing to pay. */
export const claimEarlyAccess = async (code: string): Promise<BillingSummary> =>
    (await backendClient.post<BillingSummary>("billing/early-access/claim/", { code })).data;

export interface CheckoutPayload {
    plan: PlanCode;
    phone: string;
    /** One per press of Pay; resending it after a dropped connection never sends a second prompt. */
    request_id: string;
    /** The amount the owner was shown. The server refuses (409 price_changed) if it no longer holds. */
    expected_amount?: number;
}

export const startCheckout = async (payload: CheckoutPayload): Promise<Payment> =>
    (await backendClient.post<Payment>("billing/checkout/", payload, { timeout: 45000 })).data;

export const getPayment = async (id: number): Promise<PaymentWithBilling> =>
    (await backendClient.get<PaymentWithBilling>(`billing/payments/${id}/`)).data;

/** True when the server refused because the plan's business or team limit is reached. */
export function isPlanLimit(error: unknown): boolean {
    if (!error || typeof error !== "object" || !("response" in error)) return false;
    const data = (error as { response?: { status?: number; data?: { code?: string } } }).response;
    return data?.status === 403 && data.data?.code === "plan_limit";
}
