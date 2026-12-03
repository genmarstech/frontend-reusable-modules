import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowRight, Check, Info } from "lucide-react";
import { PageLoading } from "../../components/ui";
import { useAuth } from "../../context/auth-context";
import { getEarlyAccessInvite } from "../../lib/api/billing";
import { rememberEarlyAccess } from "../../lib/earlyAccess";
import { formatDate } from "../../lib/plans";
import { usePageMeta } from "../../lib/usePageMeta";
import type { EarlyAccessInvite } from "../../types/billing";

const INCLUDED = [
    "Every Velora feature, on the biggest plan",
    "No M-Pesa payment, no card, nothing to pay",
    "Your own booking page, reminders and team schedule",
];

/**
 * The page an early access link opens (/early-access/<code>): made by the Velora team
 * for friends, family and early testers. Signing up from here costs nothing. The code
 * is remembered and used once they have an account (see lib/earlyAccess.ts).
 */
function EarlyAccess() {
    const { code = "" } = useParams();
    const { isAuthenticated } = useAuth();
    const [invite, setInvite] = useState<EarlyAccessInvite | null>(null);
    const [failed, setFailed] = useState(false);
    // A personal link: kept out of search results (no description = noindex).
    usePageMeta("Early access");

    useEffect(() => {
        let active = true;
        getEarlyAccessInvite(code)
            .then((data) => {
                if (!active) return;
                setInvite(data);
                if (data.valid) rememberEarlyAccess(code);
            })
            .catch(() => active && setFailed(true));
        return () => {
            active = false;
        };
    }, [code]);

    if (failed) {
        return (
            <section className="page-intro ea-intro">
                <span className="section-eyebrow">Early access</span>
                <h1>
                    We couldn't check <span>this link.</span>
                </h1>
                <p>Check your connection and open the link again.</p>
            </section>
        );
    }
    if (!invite) return <PageLoading label="Checking your link..." />;

    if (!invite.valid) {
        return (
            <section className="page-intro ea-intro">
                <span className="section-eyebrow">Early access</span>
                <h1>
                    This link <span>doesn't work any more.</span>
                </h1>
                <p>{invite.detail} Ask the person who sent it for a new one, or see our plans.</p>
                <div className="ea-actions">
                    <Link to="/pricing" className="hero2-secondary">
                        See pricing
                    </Link>
                </div>
            </section>
        );
    }

    const length = invite.access_days ? ` for ${invite.access_days} days` : "";
    return (
        <section className="page-intro ea-intro">
            <span className="section-eyebrow">Early access</span>
            <h1>
                You're invited to Velora.
                <br />
                <span>You won't pay anything.</span>
            </h1>
            <p>
                Sign up with this link and you won't pay anything{length}. You get every feature while we build Velora
                together, so tell us what works and what doesn't.
            </p>

            <ul className="ea-list">
                {INCLUDED.map((item) => (
                    <li key={item}>
                        <Check size={17} aria-hidden="true" /> {item}
                    </li>
                ))}
            </ul>

            <div className="ea-actions">
                {isAuthenticated ? (
                    <Link to="/businesses" className="hero2-primary">
                        Use it on my account <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                ) : (
                    <>
                        <Link to="/register?early=1" className="hero2-primary">
                            Create your account <ArrowRight size={18} aria-hidden="true" />
                        </Link>
                        <Link to="/login" className="hero2-secondary">
                            I already have an account
                        </Link>
                    </>
                )}
            </div>

            {invite.expires_at && (
                <p className="ea-note">
                    <Info size={15} aria-hidden="true" /> Sign up by {formatDate(invite.expires_at)}; the link stops
                    working after that.
                </p>
            )}
        </section>
    );
}

export default EarlyAccess;
