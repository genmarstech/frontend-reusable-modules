import { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router";
import { getMyBusiness } from "../lib/api/auth";
import { getLastBusiness } from "../lib/lastBusiness";
import { PageLoading } from "../components/ui";
import { Logo } from "../components/Brand";
import SupportPage from "./dashboard/SupportPage";
import "../styles/dashboard.css";
import "../styles/dashboard-refresh.css";

/**
 * /support and /support/<ticket> (links in support emails and on the help page) open the
 * Support page inside the owner's dashboard, for the business they used last.
 */
function SupportRedirect() {
    const { ticketId } = useParams<{ ticketId?: string }>();
    const [target, setTarget] = useState<string | null>(null);
    useEffect(() => {
        const last = getLastBusiness();
        const go = (slug: string | null) =>
            setTarget(slug ? `/dashboard/${encodeURIComponent(slug)}/support${ticketId ? `/${ticketId}` : ""}` : "");
        getMyBusiness()
            .then((list) => {
                const rows = Array.isArray(list) ? list : [];
                go((rows.find((b) => b.slug === last) || rows[0])?.slug || null);
            })
            .catch(() => go(last));
    }, [ticketId]);
    if (target === null) return <PageLoading label="Opening support..." />;
    if (target) return <Navigate to={target} replace />;
    // No business yet (still setting up): the same Support page, on its own.
    return (
        <div className="sup-standalone">
            <a href="/businesses" className="sup-standalone-logo" aria-label="Your businesses"><Logo /></a>
            <SupportPage />
        </div>
    );
}

export default SupportRedirect;
