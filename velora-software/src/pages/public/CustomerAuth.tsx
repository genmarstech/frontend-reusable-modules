import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";

import { loginCustomer, registerCustomer, requestCustomerPasswordReset } from "../../lib/api/customers";
import { clearGoogleParams, finishGoogleSignIn, googleErrorMessage, googleStartUrl } from "../../lib/api/google";
import { GoogleButton, OrDivider } from "../../components/GoogleButton";
import { fieldErrorsFrom, handleApiError } from "../../lib/api/handleErrors";
import type { CustomerSession } from "../../types/customers";
import { Alert, Field } from "../../components/ui";

export type AuthMode = "join" | "signin";
type FormMode = AuthMode | "forgot" | "google";

/**
 * Sign up ("join") or sign in as a customer of one business, from its booking link.
 * Customers are identified by their phone number, so the same account works at
 * every Velora business (and, later, on WhatsApp and Telegram).
 */
export function CustomerAuthForm({
    businessSlug,
    businessName,
    initialMode = "join",
    googleSignIn = false,
    googlePending = null,
    onDone,
    onCancel,
}: {
    businessSlug: string;
    businessName: string;
    initialMode?: AuthMode;
    /** Offer "Continue with Google" (from the customer session). */
    googleSignIn?: boolean;
    /** A first-time Google sign-in still waiting for a name and WhatsApp number. */
    googlePending?: CustomerSession["google_pending"];
    onDone: (session: CustomerSession) => void;
    onCancel?: () => void;
}) {
    const [mode, setMode] = useState<FormMode>(googlePending ? "google" : initialMode);
    const [form, setForm] = useState({ full_name: "", phone_number: "", email: "", password: "" });
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    // A refused Google sign-in comes back to this page as ?google_error=<code>.
    const [error, setError] = useState(() => googleErrorMessage(new URLSearchParams(window.location.search).get("google_error")));
    const [busy, setBusy] = useState(false);
    useEffect(clearGoogleParams, []);

    const switchTo = (next: FormMode) => {
        setMode(next);
        setError("");
        setErrors({});
    };

    const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setErrors({});
        setError("");
        const missing: Record<string, string> = {};
        if (mode === "join" && form.full_name.trim().length < 2) missing.full_name = "Please enter your name.";
        if (!form.phone_number.trim()) missing.phone_number = "Please enter your phone number.";
        if (mode === "join" && !form.email.trim()) missing.email = "Please enter your email so we can send your confirmations.";
        if (!form.password) missing.password = "Please enter a password.";
        else if (mode === "join" && form.password.length < 8) missing.password = "Use at least 8 characters.";
        if (Object.keys(missing).length) {
            setErrors(missing);
            return;
        }
        setBusy(true);
        try {
            const session =
                mode === "join"
                    ? await registerCustomer({
                          business: businessSlug,
                          full_name: form.full_name.trim(),
                          phone_number: form.phone_number.trim(),
                          email: form.email.trim(),
                          password: form.password,
                      })
                    : await loginCustomer({
                          business: businessSlug,
                          phone_number: form.phone_number.trim(),
                          password: form.password,
                      });
            onDone(session);
        } catch (err) {
            const fields = fieldErrorsFrom(err);
            setErrors(fields);
            const apiError = handleApiError(err);
            if (apiError.status === 429) {
                setError("Too many attempts. Please wait a little and try again.");
            } else if (!Object.keys(fields).some((k) => k in form) || mode === "signin") {
                setError(apiError.message);
            }
        } finally {
            setBusy(false);
        }
    };

    if (mode === "google" && googlePending) {
        return (
            <GoogleFinish
                businessSlug={businessSlug}
                businessName={businessName}
                pending={googlePending}
                onDone={onDone}
                onSignIn={() => switchTo("signin")}
            />
        );
    }

    if (mode === "forgot") {
        return (
            <CustomerForgotPassword
                businessSlug={businessSlug}
                businessName={businessName}
                initialIdentifier={form.phone_number}
                onBack={() => switchTo("signin")}
            />
        );
    }

    return (
        <form className="bk-auth" onSubmit={submit} noValidate>
            <div className="bk-auth-tabs" role="tablist" aria-label="Account">
                <button type="button" role="tab" aria-selected={mode === "join"} className={mode === "join" ? "active" : ""} onClick={() => switchTo("join")}>
                    New here
                </button>
                <button type="button" role="tab" aria-selected={mode === "signin"} className={mode === "signin" ? "active" : ""} onClick={() => switchTo("signin")}>
                    I have an account
                </button>
            </div>
            <h2>{mode === "join" ? `Become a ${businessName} client` : "Welcome back"}</h2>
            <p className="bk-sub">
                {mode === "join"
                    ? "Save your details once. Next time, book or rebook your favourite service in a tap."
                    : "Sign in with your phone number to see your bookings and rebook in a tap."}
            </p>
            <Alert>{error}</Alert>
            {googleSignIn && (
                <>
                    <GoogleButton
                        variant="booking"
                        href={googleStartUrl({ as: "customer", business: businessSlug, next: window.location.pathname })}
                    />
                    <OrDivider label="or use your phone number" />
                </>
            )}
            <div className="v-form-grid">
                {mode === "join" && (
                    <Field label="Full name" error={errors.full_name}>
                        <input value={form.full_name} onChange={set("full_name")} autoComplete="name" required />
                    </Field>
                )}
                <Field label="Phone number" error={errors.phone_number} hint={mode === "join" ? "This is how you sign in." : undefined}>
                    <input type="tel" inputMode="tel" placeholder="07XX XXX XXX" autoComplete="tel" value={form.phone_number} onChange={set("phone_number")} required />
                </Field>
                {mode === "join" && (
                    <Field label="Email" error={errors.email} hint="For your confirmations and reminders.">
                        <input type="email" autoComplete="email" value={form.email} onChange={set("email")} required />
                    </Field>
                )}
                <Field label="Password" error={errors.password} hint={mode === "join" ? "At least 8 characters." : undefined}>
                    <span className="bk-password">
                        <input
                            type={showPassword ? "text" : "password"}
                            autoComplete={mode === "join" ? "new-password" : "current-password"}
                            value={form.password}
                            onChange={set("password")}
                            required
                        />
                        <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>
                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                    </span>
                </Field>
            </div>
            <div className="bk-actions">
                {onCancel ? (
                    <button type="button" className="bk-back" onClick={onCancel}>← Back</button>
                ) : (
                    <span />
                )}
                <button type="submit" className="v-btn" disabled={busy}>
                    {busy ? "Please wait..." : mode === "join" ? "Join and continue" : "Sign in"}
                </button>
            </div>
            {mode === "signin" && (
                <p className="v-hint bk-auth-help">
                    Forgot your password?{" "}
                    <button type="button" className="bk-link" onClick={() => switchTo("forgot")}>
                        Reset it by email
                    </button>
                </p>
            )}
        </form>
    );
}

/** "Forgot password" on a booking link: the customer gives their phone or email and gets a link by email. */
function CustomerForgotPassword({
    businessSlug,
    businessName,
    initialIdentifier,
    onBack,
}: {
    businessSlug: string;
    businessName: string;
    initialIdentifier: string;
    onBack: () => void;
}) {
    const [identifier, setIdentifier] = useState(initialIdentifier);
    const [fieldError, setFieldError] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [sent, setSent] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        if (!identifier.trim()) {
            setFieldError("Enter the phone number or email on your account.");
            return;
        }
        setFieldError("");
        setBusy(true);
        try {
            await requestCustomerPasswordReset(businessSlug, identifier.trim());
            setSent(true);
        } catch (err) {
            const apiError = handleApiError(err);
            setError(apiError.status === 429 ? "Too many requests. Please wait a little and try again." : apiError.message);
        } finally {
            setBusy(false);
        }
    };

    if (sent) {
        return (
            <div className="bk-auth">
                <h2>Check your email</h2>
                <p className="bk-sub">
                    If that matches a Velora account, we've emailed a link to choose a new password. It works once and
                    expires after an hour. It can take a few minutes, so check your spam folder too.
                </p>
                <Alert kind="info">
                    No email on your account? You can still book as a guest, and {businessName} can help with your bookings.
                </Alert>
                <div className="bk-actions">
                    <button type="button" className="bk-back" onClick={onBack}>← Back to sign in</button>
                    <button type="button" className="v-btn v-btn-ghost" onClick={() => setSent(false)}>Send again</button>
                </div>
            </div>
        );
    }

    return (
        <form className="bk-auth" onSubmit={submit} noValidate>
            <h2>Reset your password</h2>
            <p className="bk-sub">
                Enter the phone number or email on your account. We'll email you a link to choose a new password.
            </p>
            <Alert>{error}</Alert>
            <div className="v-form-grid">
                <Field full label="Phone number or email" error={fieldError} hint="The same account works at every business on Velora.">
                    <input
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="07XX XXX XXX or you@example.com"
                        autoComplete="username"
                        autoFocus
                        required
                    />
                </Field>
            </div>
            <div className="bk-actions">
                <button type="button" className="bk-back" onClick={onBack}>← Back to sign in</button>
                <button type="submit" className="v-btn" disabled={busy}>
                    {busy ? "Sending..." : "Email me a link"}
                </button>
            </div>
        </form>
    );
}

/**
 * The one extra step for a first-time Google customer. Google gives us their name and
 * email but not a phone number, and the phone number is how a customer is known on
 * Velora (and how WhatsApp reminders reach them).
 */
function GoogleFinish({
    businessSlug,
    businessName,
    pending,
    onDone,
    onSignIn,
}: {
    businessSlug: string;
    businessName: string;
    pending: NonNullable<CustomerSession["google_pending"]>;
    onDone: (session: CustomerSession) => void;
    onSignIn: () => void;
}) {
    const [form, setForm] = useState({ full_name: pending.full_name, phone_number: "" });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [error, setError] = useState("");
    const [taken, setTaken] = useState(false);
    const [busy, setBusy] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        setTaken(false);
        const missing: Record<string, string> = {};
        if (form.full_name.trim().length < 2) missing.full_name = "Please enter your name.";
        if (!form.phone_number.trim()) missing.phone_number = "Please enter your WhatsApp number.";
        setErrors(missing);
        if (Object.keys(missing).length) return;
        setBusy(true);
        try {
            onDone(await finishGoogleSignIn({
                business: businessSlug,
                full_name: form.full_name.trim(),
                phone_number: form.phone_number.trim(),
            }));
        } catch (err) {
            const fields = fieldErrorsFrom(err);
            setErrors(fields);
            const apiError = handleApiError(err);
            const code = (apiError.errors as { code?: string } | null)?.code;
            setTaken(code === "phone_taken");
            if (apiError.status === 429) setError("Too many attempts. Please wait a little and try again.");
            else if (!fields.phone_number && !fields.full_name) setError(apiError.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <form className="bk-auth" onSubmit={submit} noValidate>
            <h2>Almost there</h2>
            <p className="bk-sub">
                You're signed in with Google as <strong>{pending.email}</strong>. Add your name and WhatsApp number
                so {businessName} can send your confirmations and reminders. You only do this once.
            </p>
            <Alert>{error}</Alert>
            <div className="v-form-grid">
                <Field label="Full name" error={errors.full_name}>
                    <input
                        value={form.full_name}
                        onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                        autoComplete="name"
                        required
                    />
                </Field>
                <Field label="WhatsApp number" error={errors.phone_number} hint="Your bookings and reminders come here.">
                    <input
                        type="tel"
                        inputMode="tel"
                        placeholder="07XX XXX XXX"
                        autoComplete="tel"
                        value={form.phone_number}
                        onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                        autoFocus
                        required
                    />
                </Field>
            </div>
            <div className="bk-actions">
                <button type="button" className="bk-back" onClick={onSignIn}>Use my phone number instead</button>
                <button type="submit" className="v-btn" disabled={busy}>
                    {busy ? "Please wait..." : "Continue"}
                </button>
            </div>
            {taken && (
                <p className="v-hint bk-auth-help">
                    Already booked with that number before?{" "}
                    <button type="button" className="bk-link" onClick={onSignIn}>Sign in with your password</button>
                </p>
            )}
        </form>
    );
}
