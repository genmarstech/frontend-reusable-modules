import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Eye, EyeOff, KeyRound } from "lucide-react";

import { getPublicBusiness, mediaUrl } from "../../lib/api/bookings";
import { confirmCustomerPasswordReset, validateCustomerPasswordReset } from "../../lib/api/customers";
import { fieldErrorsFrom, handleApiError } from "../../lib/api/handleErrors";
import type { PublicBusiness } from "../../types/bookings";
import { Alert, Field, PageLoading } from "../../components/ui";
import { BookingFooter, BookingShell } from "../../components/BookingShell";
import { LostArt } from "../../components/Illustrations";
import StatusPage from "../../components/StatusPage";
import { usePageMeta } from "../../lib/usePageMeta";
import { checkNewPassword, useResetLink } from "../../lib/passwordReset";
import "../../styles/dashboard.css";
import "../../styles/booking.css";
import "../../styles/booking-spa.css";

/** /book/<slug>/reset-password?uid=..&token=..: a customer chooses a new password from the emailed link. */
function CustomerResetPassword() {
    const { businessRef = "" } = useParams<{ businessRef: string }>();
    const navigate = useNavigate();
    const { uid, token } = useResetLink();
    const [business, setBusiness] = useState<PublicBusiness | null>(null);
    const [loadError, setLoadError] = useState(false);
    const [state, setState] = useState<"checking" | "ready" | "invalid">(uid && token ? "checking" : "invalid");
    const [firstName, setFirstName] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [show, setShow] = useState(false);
    const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    usePageMeta(business ? `New password · ${business.business_name}` : "New password");

    useEffect(() => {
        let active = true;
        getPublicBusiness(businessRef.trim().toLowerCase())
            .then((b) => active && setBusiness(b))
            .catch(() => active && setLoadError(true));
        return () => {
            active = false;
        };
    }, [businessRef]);

    useEffect(() => {
        if (!uid || !token) return;
        let active = true;
        validateCustomerPasswordReset({ uid, token })
            .then((res) => {
                if (!active) return;
                setFirstName(res.first_name || "");
                setState("ready");
            })
            .catch(() => active && setState("invalid"));
        return () => {
            active = false;
        };
    }, [uid, token]);

    if (loadError) {
        return (
            <StatusPage art={<LostArt />} title="Booking page not found" text="This link may have changed. Ask the business for their latest link.">
                <Link to="/" className="v-btn">Go to Velora</Link>
            </StatusPage>
        );
    }
    if (!business || state === "checking") return <PageLoading label="Checking your link..." />;

    const shell = {
        name: business.business_name,
        slug: business.slug,
        logo: mediaUrl(business.business_logo),
        category: business.business_category,
        whatsappNumber: business.whatsapp_number,
        email: business.business_email,
    };

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        const found = checkNewPassword(password, confirm);
        setErrors(found);
        if (Object.keys(found).length) return;
        setBusy(true);
        try {
            await confirmCustomerPasswordReset({ business: business.slug, uid, token, password });
            navigate(`/book/${business.slug}/account`, { replace: true });
        } catch (err) {
            const fields = fieldErrorsFrom(err);
            if (fields.password) setErrors({ password: fields.password });
            else if (fields.code === "invalid_link") setState("invalid");
            else {
                const apiError = handleApiError(err);
                setError(apiError.status === 429 ? "Too many attempts. Please wait a little and try again." : apiError.message);
            }
        } finally {
            setBusy(false);
        }
    };

    return (
        <BookingShell
            business={shell}
            chip={<><KeyRound size={15} /> Your account</>}
            title={state === "invalid" ? "This link has expired" : "Choose a new password"}
            intro={
                state === "invalid"
                    ? "Reset links work once and only for an hour. Ask for a new one from the sign-in page."
                    : `${firstName ? `Hi ${firstName}. ` : ""}Your new password works at every business you book with on Velora.`
            }
            links={<Link to={`/book/${business.slug}`}>Our services</Link>}
            cta={{ label: "Book now", to: `/book/${business.slug}` }}
        >
            <div className="bkx-card">
                <div className="bkx-narrow">
                    {state === "invalid" ? (
                        <div className="bk-auth">
                            <h2>Ask for a new link</h2>
                            <p className="bk-sub">
                                Go to sign in, choose “Reset it by email” and use the newest email we send you.
                            </p>
                            <div className="bk-actions">
                                <Link to={`/book/${business.slug}`} className="bk-back">← Back to {business.business_name}</Link>
                                <Link to={`/book/${business.slug}/account`} className="v-btn">Go to sign in</Link>
                            </div>
                        </div>
                    ) : (
                        <form className="bk-auth" onSubmit={submit} noValidate>
                            <h2>New password</h2>
                            <p className="bk-sub">You'll be signed in straight after, and signed out on your other devices.</p>
                            <Alert>{error}</Alert>
                            <div className="v-form-grid">
                                <Field full label="New password" error={errors.password} hint="At least 8 characters. Avoid common words and all-number passwords.">
                                    <span className="bk-password">
                                        <input
                                            type={show ? "text" : "password"}
                                            autoComplete="new-password"
                                            autoFocus
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            required
                                        />
                                        <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"}>
                                            {show ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </span>
                                </Field>
                                <Field full label="Confirm new password" error={errors.confirm}>
                                    <input
                                        type={show ? "text" : "password"}
                                        autoComplete="new-password"
                                        value={confirm}
                                        onChange={(e) => setConfirm(e.target.value)}
                                        required
                                    />
                                </Field>
                            </div>
                            <div className="bk-actions">
                                <Link to={`/book/${business.slug}`} className="bk-back">← Back</Link>
                                <button type="submit" className="v-btn" disabled={busy}>
                                    {busy ? "Saving..." : "Save and sign in"}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
            <BookingFooter business={shell}>
                <Link to={`/book/${business.slug}`}>Back to {business.business_name}</Link>
                <br />
            </BookingFooter>
        </BookingShell>
    );
}

export default CustomerResetPassword;
