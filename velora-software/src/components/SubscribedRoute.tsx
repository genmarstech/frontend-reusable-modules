import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../context/auth-context";
import { BillingContext } from "../context/billing-context";
import { getSubscription } from "../lib/api/billing";
import { claimPendingEarlyAccess } from "../lib/earlyAccess";
import { handleApiError } from "../lib/api/handleErrors";
import type { BillingSummary } from "../types/billing";
import { PageLoading } from "./ui";

/**
 * The workspace: signed in *and* on a paid-up plan. Owners without one go to the plan
 * page first. The server enforces the same rule (402 on every owner API), so this is
 * only to send people to the right page rather than show them errors.
 */
function SubscribedRoute() {
    const { user, isAuthenticated, loading } = useAuth();
    const location = useLocation();
    const [billing, setBilling] = useState<BillingSummary | null>(null);
    const [failed, setFailed] = useState("");

    const refreshBilling = useCallback(async () => {
        try {
            setBilling(await getSubscription());
            setFailed("");
        } catch (err) {
            setFailed(handleApiError(err).message);
        }
    }, []);

    const userId = user?.id;
    useEffect(() => {
        if (!userId) return;
        let active = true;
        // An early access link opened before logging in is used here, before the plan check.
        claimPendingEarlyAccess()
            .then((claimed) => claimed || getSubscription())
            .then((data) => active && setBilling(data))
            .catch((err) => active && setFailed(handleApiError(err).message));
        return () => {
            active = false;
        };
    }, [userId]);

    const value = useMemo(() => ({ billing, refreshBilling }), [billing, refreshBilling]);

    if (loading) return <PageLoading label="Checking your session..." />;
    if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    if (failed && !billing) {
        return (
            <div className="plan-gate-error" role="alert">
                <p>{failed}</p>
                <button type="button" onClick={() => window.location.reload()}>
                    Try again
                </button>
            </div>
        );
    }
    if (!billing) return <PageLoading label="Opening your workspace..." />;
    if (billing.paywall && !billing.has_access) return <Navigate to="/onboarding/plan" replace />;

    return (
        <BillingContext.Provider value={value}>
            <Outlet />
        </BillingContext.Provider>
    );
}

export default SubscribedRoute;
