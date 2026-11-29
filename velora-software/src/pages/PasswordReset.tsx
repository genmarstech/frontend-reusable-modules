import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import {
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    Eye,
    EyeOff,
    KeyRound,
    Loader2,
    LockKeyhole,
    Mail,
    MailCheck,
    ShieldCheck,
} from "lucide-react";

import { Logo } from "../components/Brand";
import ProductPeek from "../components/ProductPeek";
import { confirmPasswordReset, requestPasswordReset, validatePasswordReset } from "../lib/api/auth";
import { fieldErrorsFrom, handleApiError } from "../lib/api/handleErrors";
import { useAuth } from "../context/auth-context";
import { usePageMeta } from "../lib/usePageMeta";
import { checkNewPassword, useResetLink } from "../lib/passwordReset";
import "./Login.css";

/**
 * "Forgot password" for business owners: /forgot-password asks for the email,
 * and the link in the email opens /reset-password?uid=..&token=.. to choose a new one.
 * Both use the login page's frame so the flow feels like one place.
 */

function AuthFrame({ tag, children }: { tag: string; children: ReactNode }) {
    return (
        <main className="login-page">
            <section className="login-brand">
                <div className="login-brand-content">
                    <Link to="/" className="login-logo" aria-label="Velora home">
                        <Logo />
                    </Link>
                    <div className="login-brand-message">
                        <div className="login-brand-tag">
                            <KeyRound size={15} />
                            <span>{tag}</span>
                        </div>
                        <h1>
                            Back to your
                            <br />
                            <em>bookings</em>
                            <br />
                            in a minute.
                        </h1>
                        <p>
                            We'll email you a secure link to choose a new password. Your bookings,
                            clients and settings stay exactly as they are.
                        </p>
                    </div>
                    <ProductPeek />
                    <div className="login-brand-bottom">
                        <div className="login-brand-icon">
                            <ShieldCheck size={22} />
                        </div>
                        <span>Reset links work once and expire after an hour.</span>
                    </div>
                </div>
            </section>

            <section className="login-form-section">
                <div className="login-top">
                    <span>Remembered it?</span>
                    <Link to="/login">
                        Log in <ArrowRight size={15} />
                    </Link>
                </div>
                <div className="login-form-container">{children}</div>
                <div className="login-copyright">© {new Date().getFullYear()} Velora. All rights reserved.</div>
            </section>
        </main>
    );
}

function ErrorBox({ children }: { children: ReactNode }) {
    if (!children) return null;
    return (
        <div className="login-alert" role="alert">
            <AlertCircle size={18} />
            <span>{children}</span>
        </div>
    );
}

export function ForgotPassword() {
    usePageMeta("Forgot password");
    const location = useLocation();
    const [email, setEmail] = useState((location.state as { email?: string } | null)?.email || "");
    const [fieldError, setFieldError] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [sentTo, setSentTo] = useState("");

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        const value = email.trim().toLowerCase();
        if (!/^\S+@\S+\.\S+$/.test(value)) {
            setFieldError("Enter a valid email address.");
            return;
        }
        setFieldError("");
        setBusy(true);
        try {
            await requestPasswordReset(value);
            setSentTo(value);
        } catch (err) {
            const apiError = handleApiError(err);
            setError(
                apiError.status === 429
                    ? "Too many requests. Please wait a little and try again."
                    : apiError.message,
            );
        } finally {
            setBusy(false);
        }
    };

    if (sentTo) {
        return (
            <AuthFrame tag="CHECK YOUR INBOX">
                <div className="login-heading">
                    <span className="login-eyebrow">ALMOST THERE</span>
                    <h2>Check your email</h2>
                    <p>
                        If <strong>{sentTo}</strong> has a Velora account, a link to reset your password is on its way.
                        It can take a few minutes, so check your spam folder too.
                    </p>
                </div>
                <div className="reset-note">
                    <MailCheck size={20} />
                    <span>The link works once and expires after an hour. Didn't get it? You can ask again.</span>
                </div>
                <button type="button" className="login-submit reset-secondary" onClick={() => setSentTo("")}>
                    Use a different email
                </button>
                <Link to="/login" className="reset-back">
                    <ArrowLeft size={15} /> Back to log in
                </Link>
            </AuthFrame>
        );
    }

    return (
        <AuthFrame tag="FORGOT PASSWORD">
            <div className="login-heading">
                <span className="login-eyebrow">IT HAPPENS TO EVERYONE</span>
                <h2>Reset your password</h2>
                <p>Enter the email you use for Velora and we'll send you a link to choose a new password.</p>
            </div>
            <ErrorBox>{error}</ErrorBox>
            <form onSubmit={submit} noValidate>
                <div className="login-field">
                    <label htmlFor="reset-email">Email address</label>
                    <div className={`login-input ${fieldError ? "login-input-error" : ""}`}>
                        <Mail size={18} />
                        <input
                            id="reset-email"
                            type="email"
                            placeholder="you@example.com"
                            autoComplete="email"
                            autoFocus
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>
                    {fieldError && <small className="login-field-error">{fieldError}</small>}
                </div>
                <button type="submit" className="login-submit" disabled={busy}>
                    {busy ? (
                        <>
                            <Loader2 size={18} className="login-spinner" /> Sending link...
                        </>
                    ) : (
                        <>
                            Send reset link <ArrowRight size={18} />
                        </>
                    )}
                </button>
            </form>
            <Link to="/login" className="reset-back">
                <ArrowLeft size={15} /> Back to log in
            </Link>
        </AuthFrame>
    );
}

function PasswordFields({
    password,
    confirm,
    onPassword,
    onConfirm,
    errors,
}: {
    password: string;
    confirm: string;
    onPassword: (v: string) => void;
    onConfirm: (v: string) => void;
    errors: { password?: string; confirm?: string };
}) {
    const [show, setShow] = useState(false);
    return (
        <>
            <div className="login-field">
                <label htmlFor="new-password">New password</label>
                <div className={`login-input ${errors.password ? "login-input-error" : ""}`}>
                    <LockKeyhole size={18} />
                    <input
                        id="new-password"
                        type={show ? "text" : "password"}
                        placeholder="At least 8 characters"
                        autoComplete="new-password"
                        autoFocus
                        value={password}
                        onChange={(e) => onPassword(e.target.value)}
                    />
                    <button
                        type="button"
                        className="login-password-toggle"
                        onClick={() => setShow(!show)}
                        aria-label={show ? "Hide password" : "Show password"}
                    >
                        {show ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                </div>
                {errors.password ? (
                    <small className="login-field-error">{errors.password}</small>
                ) : (
                    <small className="reset-hint">Use 8 or more characters. Avoid common words and all-number passwords.</small>
                )}
            </div>
            <div className="login-field">
                <label htmlFor="confirm-password">Confirm new password</label>
                <div className={`login-input ${errors.confirm ? "login-input-error" : ""}`}>
                    <LockKeyhole size={18} />
                    <input
                        id="confirm-password"
                        type={show ? "text" : "password"}
                        placeholder="Type it again"
                        autoComplete="new-password"
                        value={confirm}
                        onChange={(e) => onConfirm(e.target.value)}
                    />
                </div>
                {errors.confirm && <small className="login-field-error">{errors.confirm}</small>}
            </div>
        </>
    );
}

export function ResetPassword() {
    usePageMeta("Choose a new password");
    const { uid, token } = useResetLink();
    const navigate = useNavigate();
    const { login } = useAuth();
    const [state, setState] = useState<"checking" | "ready" | "invalid">(uid && token ? "checking" : "invalid");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!uid || !token) return;
        let active = true;
        validatePasswordReset({ uid, token })
            .then((res) => {
                if (!active) return;
                setEmail(res.email || "");
                setState("ready");
            })
            .catch(() => active && setState("invalid"));
        return () => {
            active = false;
        };
    }, [uid, token]);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        const found = checkNewPassword(password, confirm);
        setErrors(found);
        if (Object.keys(found).length) return;
        setBusy(true);
        try {
            const res = await confirmPasswordReset({ uid, token, password });
            login(res.user);
            navigate("/businesses", { replace: true });
        } catch (err) {
            const fields = fieldErrorsFrom(err);
            if (fields.password) {
                setErrors({ password: fields.password });
            } else if (fields.code === "invalid_link") {
                setState("invalid");
            } else {
                const apiError = handleApiError(err);
                setError(apiError.status === 429 ? "Too many attempts. Please wait a little and try again." : apiError.message);
            }
        } finally {
            setBusy(false);
        }
    };

    if (state === "checking") {
        return (
            <AuthFrame tag="NEW PASSWORD">
                <div className="reset-checking" role="status">
                    <Loader2 size={20} className="login-spinner" /> Checking your link...
                </div>
            </AuthFrame>
        );
    }

    if (state === "invalid") {
        return (
            <AuthFrame tag="NEW PASSWORD">
                <div className="login-heading">
                    <span className="login-eyebrow">LINK EXPIRED</span>
                    <h2>This link has expired</h2>
                    <p>
                        Reset links work once and only for an hour, so this one can't be used any more.
                        Ask for a new one and use the latest email.
                    </p>
                </div>
                <Link to="/forgot-password" className="login-submit">
                    Send a new link <ArrowRight size={18} />
                </Link>
                <Link to="/login" className="reset-back">
                    <ArrowLeft size={15} /> Back to log in
                </Link>
            </AuthFrame>
        );
    }

    return (
        <AuthFrame tag="NEW PASSWORD">
            <div className="login-heading">
                <span className="login-eyebrow">ALMOST DONE</span>
                <h2>Choose a new password</h2>
                <p>
                    {email ? (
                        <>For <strong>{email}</strong>. You'll be logged in straight after.</>
                    ) : (
                        "You'll be logged in straight after."
                    )}
                </p>
            </div>
            <ErrorBox>{error}</ErrorBox>
            <form onSubmit={submit} noValidate>
                {/* Lets password managers save the new password against the right account. */}
                <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
                <PasswordFields
                    password={password}
                    confirm={confirm}
                    onPassword={setPassword}
                    onConfirm={setConfirm}
                    errors={errors}
                />
                <button type="submit" className="login-submit" disabled={busy}>
                    {busy ? (
                        <>
                            <Loader2 size={18} className="login-spinner" /> Saving...
                        </>
                    ) : (
                        <>
                            <CheckCircle2 size={18} /> Save and log in
                        </>
                    )}
                </button>
            </form>
            <div className="login-security">
                <ShieldCheck size={15} />
                <span>Changing your password logs you out on your other devices.</span>
            </div>
        </AuthFrame>
    );
}
