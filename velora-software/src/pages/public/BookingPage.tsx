import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import {
    ArrowLeft,
    ArrowRight,
    CalendarDays,
    Check,
    Clock,
    History,
    Loader2,
    MessageCircle,
    RotateCcw,
    Search,
    CalendarPlus,
    UserRound,
    Users,
} from "lucide-react";

import {
    createPublicBooking,
    getPublicAvailability,
    getPublicAvailableDays,
    getPublicBusiness,
    joinWaitlist,
    mediaUrl,
    trackFunnel,
} from "../../lib/api/bookings";
import { getCustomerSession, getMyBookings, logoutCustomer, registerCustomer } from "../../lib/api/customers";
import { fieldErrorsFrom, handleApiError } from "../../lib/api/handleErrors";
import { businessJsonLd } from "../../lib/seo";
import { SITE } from "../../lib/site";
import { formatDayLabel, formatMoney, formatWhen, todayIn, zoneLabel } from "../../lib/format";
import SlotPicker, { ClockToggle } from "../../components/SlotPicker";
import { useClock } from "../../lib/useClock";
import type { PublicBooking, PublicBusiness, PublicService, Slot } from "../../types/bookings";
import type { CustomerSession, FavouriteService } from "../../types/customers";
import { CustomerAuthForm, type AuthMode } from "./CustomerAuth";
import { Alert, Field, PageLoading } from "../../components/ui";
import { LostArt, SuccessArt } from "../../components/Illustrations";
import { BookingOrnament } from "../../components/CategoryArt";
import { BookingFooter, BookingShell, BookingTrust } from "../../components/BookingShell";
import { WorkGallery } from "../../components/WorkGallery";
import { contactLinks, serviceLook } from "../../lib/bookingLook";
import { artThemeFor } from "../../lib/artTheme";
import StatusPage from "../../components/StatusPage";
import { usePageMeta } from "../../lib/usePageMeta";
import { CATEGORY_LABELS } from "../../types/business";
import "../../styles/dashboard.css";
import "../../styles/booking.css";
import "../../styles/booking-spa.css";

function getSessionKey(): string {
    const make = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
    try {
        const existing = sessionStorage.getItem("velora.bk.session");
        if (existing) return existing;
        const key = make();
        sessionStorage.setItem("velora.bk.session", key);
        return key;
    } catch {
        return make();
    }
}

/**
 * Where this visit came from: ?source= (the Instagram/TikTok bio links carry
 * one), else the referrer. Kept for the browser tab, per business, so it
 * survives a trip to sign in and back.
 */
function detectSource(param: string | null, slug: string): string {
    const key = `velora.bk.source.${slug}`;
    const clean = (param || "").trim().toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 40);
    try {
        if (clean) {
            sessionStorage.setItem(key, clean);
            return clean;
        }
        const kept = sessionStorage.getItem(key);
        if (kept) return kept;
    } catch {
        if (clean) return clean;
    }
    let found = "direct";
    try {
        const ref = document.referrer ? new URL(document.referrer).hostname : "";
        if (!ref || ref === window.location.hostname) found = "direct";
        else if (ref.includes("instagram")) found = "instagram";
        else if (ref.includes("tiktok")) found = "tiktok";
        else if (ref.includes("facebook") || ref === "fb.me" || ref.endsWith(".fb.com")) found = "facebook";
        else if (ref.includes("whatsapp") || ref.includes("wa.me")) found = "whatsapp";
        else if (ref.includes("google")) found = "google";
        else found = ref.slice(0, 40);
    } catch {
        found = "direct";
    }
    try {
        if (found !== "direct") sessionStorage.setItem(key, found);
    } catch {
        /* private mode: use it for this page only */
    }
    return found;
}

type Step = "service" | "staff" | "time" | "details" | "account" | "done";

const STEP_LABELS = ["Service", "Date & Time", "Your Details", "Confirmation"];

function BookingPage() {
    // The link is /book/<slug>; older /book/<id> links still load and are
    // swapped for the slug in the address bar.
    const { businessRef = "" } = useParams<{ businessRef: string }>();
    const ref = businessRef.trim().toLowerCase();
    const validRef = /^[a-z0-9-]+$/.test(ref);
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const sessionKey = useMemo(() => getSessionKey(), []);
    const sourceParam = searchParams.get("source") || searchParams.get("utm_source");
    const source = useMemo(() => detectSource(sourceParam, ref), [sourceParam, ref]);

    const [business, setBusiness] = useState<PublicBusiness | null>(null);
    const [loadError, setLoadError] = useState("");
    const [step, setStep] = useState<Step>("service");

    const [service, setService] = useState<PublicService | null>(null);
    const [staffId, setStaffId] = useState<number | null>(null);
    const [date, setDate] = useState("");
    const [days, setDays] = useState<{ date: string; available: number }[] | null>(null);
    const [slots, setSlots] = useState<Slot[] | null>(null);
    const [slot, setSlot] = useState<Slot | null>(null);

    const [form, setForm] = useState({ full_name: "", email: "", phone_number: "", intake_notes: "", preferred_channel: "" });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [booking, setBooking] = useState<PublicBooking | null>(null);
    const businessLd = useMemo(() => (business ? businessJsonLd(SITE.url, business) : undefined), [business]);
    usePageMeta(
        business ? `Book at ${business.business_name}` : "Book an appointment",
        business
            ? business.business_description || `Book your next appointment at ${business.business_name} online with Velora Bookings.`
            : undefined,
        businessLd
    );
    const [waitlisted, setWaitlisted] = useState(false);
    const [query, setQuery] = useState("");
    const cardRef = useRef<HTMLDivElement>(null);
    const firstStep = useRef(true);

    // On a phone the card's top can be far above the fold after a step change; bring it back.
    useEffect(() => {
        if (firstStep.current) {
            firstStep.current = false;
            return;
        }
        const top = cardRef.current?.getBoundingClientRect().top;
        if (top !== undefined && top < 0) cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, [step]);

    // Customer account: signed-in customers skip the details form and can rebook in a tap.
    const [session, setSession] = useState<CustomerSession | null>(null);
    const [authMode, setAuthMode] = useState<AuthMode>("join");
    const [returnStep, setReturnStep] = useState<Step>("service");
    const [favourites, setFavourites] = useState<FavouriteService[]>([]);
    const [saveAccount, setSaveAccount] = useState(false);
    const [password, setPassword] = useState("");
    const rebookApplied = useRef(false);
    const account = session?.authenticated ? session.account : null;

    /** Remember who is signed in, fill the waitlist fields, and load "book again" suggestions. */
    function applySession(next: CustomerSession, slug: string) {
        setSession(next);
        const acc = next.authenticated ? next.account : null;
        if (!acc) {
            setFavourites([]);
            return;
        }
        setForm((f) => ({ ...f, full_name: acc.full_name, email: acc.email, phone_number: acc.phone_number }));
        getMyBookings(slug)
            .then((res) => setFavourites(res.favourites))
            .catch(() => setFavourites([]));
    }

    useEffect(() => {
        if (!validRef) return;
        let active = true;
        getPublicBusiness(ref)
            .then((b) => {
                if (!active) return;
                setBusiness(b);
                trackFunnel(b.id, "page_view", sessionKey, source);
                // /book/<slug>?rebook=<service>&staff=<id> jumps straight to picking a time.
                const params = new URLSearchParams(window.location.search);
                const again = b.services.find((x) => x.id === Number(params.get("rebook")));
                if (again && !rebookApplied.current) {
                    rebookApplied.current = true;
                    const member = b.staff.find(
                        (m) => m.id === Number(params.get("staff")) && (!m.service_ids.length || m.service_ids.includes(again.id))
                    );
                    setService(again);
                    setStaffId(member ? member.id : null);
                    setStep("time");
                }
            })
            .catch(() => active && setLoadError("This booking page could not be found."));
        return () => {
            active = false;
        };
    }, [ref, validRef, sessionKey, source]);

    useEffect(() => {
        if (!business) return;
        let active = true;
        getCustomerSession(business.slug)
            .then((s) => {
                if (!active) return;
                applySession(s, business.slug);
                // Back from Google: finish a first-time sign-in, or show why it was refused.
                if (s.google_pending || new URLSearchParams(window.location.search).has("google_error")) {
                    setStep("account");
                }
            })
            .catch(() => active && setSession({ authenticated: false, account: null, joined: false }));
        return () => {
            active = false;
        };
    }, [business]);

    useEffect(() => {
        if (business?.slug && businessRef !== business.slug) {
            navigate(`/book/${business.slug}${location.search}`, { replace: true });
        }
    }, [business, businessRef, location.search, navigate]);

    const timeZone = business?.policy.timezone || "Africa/Nairobi";
    const [clock, setClock] = useClock(business?.policy.time_format);

    const staffForService = useMemo(
        () => (business && service ? business.staff.filter((m) => !m.service_ids.length || m.service_ids.includes(service.id)) : []),
        [business, service]
    );

    // Days with open slots for the chosen service/staff.
    useEffect(() => {
        if (!business || !service || step !== "time") return;
        let active = true;
        getPublicAvailableDays(business.id, {
            service: service.id,
            staff: staffId,
            from: todayIn(timeZone),
            days: Math.min(21, business.policy.max_advance_days + 1),
        })
            .then((res) => {
                if (!active) return;
                setDays(res.days);
                setDate((current) => current || res.days.find((d) => d.available > 0)?.date || res.days[0]?.date || "");
            })
            .catch(() => active && setDays([]));
        return () => {
            active = false;
        };
    }, [business, service, staffId, step, timeZone]);

    useEffect(() => {
        if (!business || !service || !date || step !== "time") return;
        let active = true;
        getPublicAvailability(business.id, { service: service.id, staff: staffId, date })
            .then((res) => active && setSlots(res.slots))
            .catch(() => active && setSlots([]));
        return () => {
            active = false;
        };
    }, [business, service, staffId, date, step]);

    if (loadError || !validRef) {
        return (
            <StatusPage
                art={<LostArt />}
                title="Booking page not found"
                text="This booking link may have changed. Ask the business for their latest link, or check it for typos."
            >
                <Link to="/" className="v-btn">Go to Velora</Link>
            </StatusPage>
        );
    }

    if (!business) {
        return (
<PageLoading label="Loading booking page..." />
        );
    }

    /** Picking a card only selects it; "Continue" (or a double click) moves on. */
    const selectService = (s: PublicService) => {
        if (service?.id === s.id) return;
        setService(s);
        setStaffId(null);
        setSlot(null);
        setSlots(null);
        setDays(null);
        setDate("");
        trackFunnel(business.id, "service_selected", sessionKey, source);
    };

    const continueFrom = (s: PublicService) => {
        if (service?.id !== s.id) selectService(s);
        const eligible = business.staff.filter((m) => !m.service_ids.length || m.service_ids.includes(s.id));
        setStep(eligible.length <= 1 ? "time" : "staff");
    };

    const rebook = (serviceId: number, staff: number | null) => {
        const s = business.services.find((x) => x.id === serviceId);
        if (!s) return;
        const member = business.staff.find((m) => m.id === staff && (!m.service_ids.length || m.service_ids.includes(s.id)));
        setService(s);
        setStaffId(member ? member.id : null);
        setSlot(null);
        setSlots(null);
        setDays(null);
        setDate("");
        setError("");
        trackFunnel(business.id, "service_selected", sessionKey, source);
        setStep("time");
    };

    const openAuth = (mode: AuthMode) => {
        setAuthMode(mode);
        setReturnStep(step === "account" ? returnStep : step);
        setError("");
        setStep("account");
    };

    const signedIn = (next: CustomerSession) => {
        applySession(next, business.slug);
        setStep(returnStep === "done" ? "service" : returnStep);
    };

    const signOut = async () => {
        try {
            setSession(await logoutCustomer());
        } catch {
            setSession({ authenticated: false, account: null, joined: false });
        }
        setForm({ full_name: "", email: "", phone_number: "", intake_notes: form.intake_notes, preferred_channel: "" });
    };

    const chooseSlot = (s: Slot) => {
        setSlot(s);
        trackFunnel(business.id, "slot_selected", sessionKey, source);
        setStep("details");
    };

    const deposit = service
        ? service.deposit_amount !== null && business.policy.deposit_required
            ? Number(service.deposit_amount)
            : business.policy.deposit_required
              ? (Number(service.price) * Number(business.policy.deposit_percentage)) / 100
              : 0
        : 0;

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (!service || !slot) return;
        setErrors({});
        setError("");
        const missing: Record<string, string> = {};
        if (!account) {
            if (!form.full_name.trim()) missing.full_name = "Please enter your name.";
            if (!form.phone_number.trim()) missing.phone_number = "Please enter your phone number.";
            if (!form.email.trim()) missing.email = "Please enter your email so we can send your confirmation.";
            if (saveAccount && password.length < 8) missing.password = "Use at least 8 characters.";
        }
        if (Object.keys(missing).length) {
            setErrors(missing);
            return;
        }
        setSubmitting(true);
        trackFunnel(business.id, "details_submitted", sessionKey, source);
        let signedInNow = Boolean(account);
        try {
            if (!account && saveAccount) {
                // Join first, so this booking is saved to their new account.
                const next = await registerCustomer({
                    business: business.slug,
                    full_name: form.full_name.trim(),
                    phone_number: form.phone_number.trim(),
                    email: form.email.trim(),
                    password,
                });
                applySession(next, business.slug);
                setPassword("");
                signedInNow = true;
            }
            const created = await createPublicBooking(business.id, {
                service: service.id,
                staff: staffId,
                start: slot.start,
                ...(signedInNow
                    ? {}
                    : {
                          full_name: form.full_name.trim(),
                          email: form.email.trim(),
                          phone_number: form.phone_number.trim(),
                      }),
                intake_notes: form.intake_notes.trim(),
                preferred_channel: form.preferred_channel,
                session_key: sessionKey,
                source,
            });
            setBooking(created);
            setStep("done");
            if (signedInNow) {
                getMyBookings(business.slug).then((res) => setFavourites(res.favourites)).catch(() => undefined);
            }
        } catch (err) {
            const apiError = handleApiError(err);
            setErrors(fieldErrorsFrom(err));
            setError(apiError.message);
            if (apiError.status === 409) {
                // Someone else took the slot; send them back to pick another.
                setSlot(null);
                setSlots(null);
                setStep("time");
            }
        } finally {
            setSubmitting(false);
        }
    };

    const addToWaitlist = async () => {
        if (!service || !date) return;
        if (!form.full_name.trim() || (!form.email.trim() && !form.phone_number.trim())) {
            setError("Enter your name and an email or phone number below to join the waitlist.");
            return;
        }
        try {
            await joinWaitlist(business.id, {
                service: service.id,
                staff: staffId,
                desired_date: date,
                full_name: form.full_name.trim(),
                email: form.email.trim(),
                phone_number: form.phone_number.trim(),
            });
            setWaitlisted(true);
            setError("");
        } catch (err) {
            setError(handleApiError(err).message);
        }
    };

    const stepIndex = { service: 0, staff: 0, time: 1, details: 2, account: 2, done: 3 }[step];
    const logo = mediaUrl(business.business_logo);
    const staffName = staffId ? business.staff.find((m) => m.id === staffId)?.staff_name : null;
    const artTheme = artThemeFor(business.business_category);
    const shell = {
        name: business.business_name,
        slug: business.slug,
        logo,
        category: business.business_category,
        whatsappNumber: business.whatsapp_number,
        email: business.business_email,
    };
    const categoryLabel =
        business.business_type_label || CATEGORY_LABELS[business.business_category] || business.business_category_label || "";
    const whatsappLink = contactLinks(shell).whatsapp;
    const closed = business.services.length === 0 || business.accepting_bookings === false;
    const q = query.trim().toLowerCase();
    const shownServices = q
        ? business.services.filter((s) => `${s.service_name} ${s.service_description || ""}`.toLowerCase().includes(q))
        : business.services;

    const goToStep = (i: number) => {
        if (i >= stepIndex || step === "done") return;
        if (i === 0) setStep("service");
        else if (i === 1 && service) setStep("time");
    };

    const scrollToCard = () => cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

    const work = business.work || [];
    // "Book this" under a photo: pick its service and go straight to choosing a time.
    const bookFromPhoto = (serviceId: number) => {
        const s = business.services.find((x) => x.id === serviceId);
        if (!s || s.bookable === false) return;
        continueFrom(s);
        requestAnimationFrame(scrollToCard);
    };

    return (
        <BookingShell
            business={shell}
            chip={<><CalendarDays size={15} /> Book your appointment{categoryLabel ? ` · ${categoryLabel}` : ""}</>}
            intro={business.business_description || `Book your favourite ${categoryLabel ? categoryLabel.toLowerCase() + " " : ""}service in just a few clicks.`}
            note={account && <><UserRound size={14} /> Welcome back, {account.first_name}</>}
            links={
                <>
                    <button type="button" onClick={() => { if (step !== "done") setStep("service"); scrollToCard(); }}>Our services</button>
                    {work.length > 0 && <a href="#our-work">Our work</a>}
                </>
            }
            account={
                <>
                    {business.chat_links?.whatsapp && (
                        <a className="bkx-pill" href={business.chat_links.whatsapp} target="_blank" rel="noreferrer">
                            <MessageCircle size={15} /> <span>WhatsApp</span>
                        </a>
                    )}
                    {account ? (
                        <>
                            <Link to={`/book/${business.slug}/account`} className="bkx-pill"><History size={15} /> <span>My bookings</span></Link>
                            <button type="button" className="bkx-pill bkx-pill-quiet" onClick={signOut}>Sign out</button>
                        </>
                    ) : (
                        session && step !== "account" && (
                            <button type="button" className="bkx-pill" onClick={() => openAuth("signin")}>
                                <UserRound size={15} /> <span>Sign in</span>
                            </button>
                        )
                    )}
                </>
            }
            cta={{ label: "Book appointment", onClick: scrollToCard }}
        >
                <div className="bkx-card" ref={cardRef}>
                    <ol className="bkx-stepper">
                        {STEP_LABELS.map((label, i) => {
                            const state = step === "done" || i < stepIndex ? "done" : i === stepIndex ? "current" : "todo";
                            const clickable = state === "done" && step !== "done" && (i === 0 || (i === 1 && service));
                            return (
                                <li key={label} className={`is-${state}`} aria-current={state === "current" ? "step" : undefined}>
                                    <button type="button" disabled={!clickable} onClick={() => goToStep(i)}>
                                        <span className="bkx-step-dot">{state === "done" ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
                                        <span className="bkx-step-label">{label}</span>
                                    </button>
                                </li>
                            );
                        })}
                    </ol>

                    <div className={`bkx-body ${step === "done" ? "is-done" : ""}`}>
                        <div className="bkx-main">
                            {step !== "done" && <Alert>{error}</Alert>}

                            {step === "account" && (
                                <CustomerAuthForm
                                    businessSlug={business.slug}
                                    businessName={business.business_name}
                                    initialMode={authMode}
                                    googleSignIn={session?.google_sign_in}
                                    googlePending={session?.google_pending}
                                    onDone={signedIn}
                                    onCancel={() => setStep(returnStep)}
                                />
                            )}

                            {step === "service" && (
                                <>
                                    {account && favourites.length > 0 && (
                                        <div className="bk-again">
                                            <h3><RotateCcw size={15} /> Book again</h3>
                                            <div className="bk-again-list">
                                                {favourites.map((f) => (
                                                    <button key={`${f.service}-${f.staff}`} type="button" className="bk-again-item" onClick={() => rebook(f.service, f.staff)}>
                                                        <strong>{f.service_name}</strong>
                                                        <small>{f.staff_name ? `with ${f.staff_name} · ` : ""}{formatMoney(f.price)}</small>
                                                        <span>Pick a time →</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    <h2 className="bkx-title">Choose a service</h2>
                                    <p className="bkx-sub">Pick the service you'd like to book.</p>
                                    {closed ? (
                                        <div className="bk-closed">
                                            <strong>{business.business_name} is not taking online bookings yet.</strong>
                                            <span>
                                                They are still setting up their booking page.
                                                {whatsappLink && (
                                                    <> Message them on <a href={whatsappLink} target="_blank" rel="noreferrer">WhatsApp</a> to book.</>
                                                )}
                                            </span>
                                        </div>
                                    ) : (
                                        <>
                                            {business.services.length > 3 && (
                                                <label className="bkx-search">
                                                    <Search size={17} aria-hidden="true" />
                                                    <input type="search" placeholder="Search for a service..." value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search for a service" />
                                                </label>
                                            )}
                                            {shownServices.length === 0 ? (
                                                <p className="bkx-empty">No service matches "{query}". <button type="button" className="bk-link" onClick={() => setQuery("")}>Show all services</button></p>
                                            ) : (
                                                <div className="bkx-services">
                                                    {shownServices.map((s) => {
                                                        const look = serviceLook(s.service_name);
                                                        const Icon = look.icon;
                                                        const active = service?.id === s.id;
                                                        return (
                                                            <button key={s.id} type="button" className={`bkx-svc ${active ? "active" : ""}`} onClick={() => selectService(s)} onDoubleClick={() => s.bookable !== false && continueFrom(s)} disabled={s.bookable === false} aria-pressed={active}>
                                                                <span className={`bkx-svc-icon tone-${look.tone}`}><Icon size={20} strokeWidth={1.6} /></span>
                                                                <span className="bkx-svc-text">
                                                                    <strong>{s.service_name}</strong>
                                                                    {s.bookable === false ? (
                                                                        <small>Not bookable online yet</small>
                                                                    ) : (
                                                                        <small><Clock size={13} /> {s.duration_minutes} min</small>
                                                                    )}
                                                                    {s.service_description && <em>{s.service_description}</em>}
                                                                </span>
                                                                <span className="bkx-svc-price">{formatMoney(s.price)}</span>
                                                                {active && <span className="bkx-svc-check"><Check size={13} strokeWidth={3} /></span>}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </>
                                    )}
                                    {session && !account && !closed && (
                                        <div className="bk-join bkx-join">
                                            <div>
                                                <strong>Book faster as a {business.business_name} client</strong>
                                                <small>Save your details once and rebook your favourite service in one tap.</small>
                                            </div>
                                            <div className="bk-join-actions">
                                                <button type="button" className="v-btn v-btn-small" onClick={() => openAuth("join")}>Join</button>
                                                <button type="button" className="bk-back" onClick={() => openAuth("signin")}>Sign in</button>
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}

                            {step === "staff" && service && (
                                <>
                                    <h2 className="bkx-title">Who would you like?</h2>
                                    <p className="bkx-sub">{service.service_name} · {service.duration_minutes} min</p>
                                    <div className="bkx-services">
                                        <button type="button" className="bkx-svc" onClick={() => { setStaffId(null); setStep("time"); }}>
                                            <span className="bkx-svc-icon tone-sage"><Users size={20} strokeWidth={1.6} /></span>
                                            <span className="bkx-svc-text"><strong>Anyone available</strong><small>Shows the most open times</small></span>
                                        </button>
                                        {staffForService.map((m) => (
                                            <button key={m.id} type="button" className={`bkx-svc ${staffId === m.id ? "active" : ""}`} onClick={() => { setStaffId(m.id); setStep("time"); }}>
                                                <span className="bkx-svc-icon tone-sage bkx-initial">{m.staff_name.charAt(0)}</span>
                                                <span className="bkx-svc-text"><strong>{m.staff_name}</strong></span>
                                            </button>
                                        ))}
                                    </div>
                                    <div className="bk-actions"><button className="bk-back" onClick={() => setStep("service")}><ArrowLeft size={15} /> Back to services</button></div>
                                </>
                            )}

                            {step === "time" && service && (
                                <>
                                    <h2 className="bkx-title">Pick a date &amp; time</h2>
                                    <p className="bkx-sub bkx-sub-clock">
                                        <span>{service.service_name}{staffName ? ` with ${staffName}` : ""} · times are {business.business_name}'s local time ({zoneLabel(timeZone)})</span>
                                        <ClockToggle clock={clock} onChange={setClock} />
                                    </p>
                                    {days === null ? (
                                        <div className="v-loading"><Loader2 size={18} className="v-spin" /> Finding open days...</div>
                                    ) : (
                                        <div className="bk-days">
                                            {days.map((d) => {
                                                const [y, m, dd] = d.date.split("-").map(Number);
                                                const dt = new Date(Date.UTC(y, m - 1, dd));
                                                return (
                                                    <button key={d.date} type="button" className={`bk-day ${date === d.date ? "active" : ""}`} onClick={() => { if (d.date !== date) { setDate(d.date); setSlots(null); setWaitlisted(false); } }}>
                                                        <small>{dt.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" })}</small>
                                                        <strong>{dd}</strong>
                                                        <em>{d.available ? `${d.available} open` : "Full"}</em>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                    {days && days.length > 0 && days.every((d) => d.available === 0) && (
                                        <div className="bk-closed">
                                            <strong>No open times in the next {days.length} days.</strong>
                                            <span>
                                                {business.business_name} has no free times for {service.service_name} right now.
                                                {whatsappLink && (
                                                    <> Message them on <a href={whatsappLink} target="_blank" rel="noreferrer">WhatsApp</a>, or join the waitlist below.</>
                                                )}
                                            </span>
                                        </div>
                                    )}
                                    {date && (
                                        <>
                                            <h3 className="bkx-day-title">{formatDayLabel(date)}</h3>
                                            {slots === null ? (
                                                <div className="v-loading"><Loader2 size={18} className="v-spin" /> Loading times...</div>
                                            ) : slots.length === 0 ? (
                                                waitlisted ? (
                                                    <Alert kind="success">You are on the waitlist for {formatDayLabel(date)}. We will message you if a slot opens. This is not a booking yet.</Alert>
                                                ) : (
                                                    <div className="bk-policy">
                                                        No open times on this day. Pick another day, or join the waitlist and we will message you if something opens up. The waitlist is not a booking.
                                                        {!account && (
                                                            <div className="v-form-grid v-form-grid-3" style={{ marginTop: 12 }}>
                                                                <input className="v-input" placeholder="Your name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
                                                                <input className="v-input" type="tel" placeholder="Phone" value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} />
                                                                <input className="v-input" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                                                            </div>
                                                        )}
                                                        <button className="v-btn v-btn-small" style={{ marginTop: 10 }} onClick={addToWaitlist}>Join the waitlist for {formatDayLabel(date)}</button>
                                                    </div>
                                                )
                                            ) : (
                                                <SlotPicker slots={slots} selected={slot?.start} onPick={chooseSlot} timeZone={timeZone} clock={clock} />
                                            )}
                                        </>
                                    )}
                                    <div className="bk-actions">
                                        <button className="bk-back" onClick={() => setStep(staffForService.length > 1 ? "staff" : "service")}><ArrowLeft size={15} /> Back</button>
                                    </div>
                                </>
                            )}

                            {step === "details" && service && slot && (
                                <form id="bk-details-form" onSubmit={submit} noValidate>
                                    <h2 className="bkx-title">{account ? "Confirm your booking" : "Your details"}</h2>
                                    <p className="bkx-sub">{account ? `${business.business_name} will confirm it and you'll get a message.` : "We will send your confirmation and reminders here."}</p>
                                    {account ? (
                                        <div className="v-form-grid">
                                            <div className="bk-booking-as v-field-full">
                                                <UserRound size={16} />
                                                <span>
                                                    Booking as <strong>{account.full_name}</strong> · {account.phone_number}
                                                    {account.email ? ` · ${account.email}` : ""}
                                                </span>
                                                <button type="button" className="bk-back" onClick={signOut}>Not you?</button>
                                            </div>
                                            <Field label="Anything we should know?" full error={errors.intake_notes}>
                                                <textarea placeholder="Allergies, hair type, preferences..." value={form.intake_notes} onChange={(e) => setForm({ ...form, intake_notes: e.target.value })} />
                                            </Field>
                                        </div>
                                    ) : (
                                    <div className="v-form-grid">
                                        <Field label="Full name" error={errors.full_name}>
                                            <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} autoComplete="name" required />
                                        </Field>
                                        <Field label="Phone number" error={errors.phone_number}>
                                            <input type="tel" placeholder="+254 7XX XXX XXX" autoComplete="tel" value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} required />
                                        </Field>
                                        <Field label="Email" error={errors.email}>
                                            <input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                                        </Field>
                                        <Field label="Where should we message you?">
                                            <select value={form.preferred_channel} onChange={(e) => setForm({ ...form, preferred_channel: e.target.value })}>
                                                <option value="">However the business prefers</option>
                                                <option value="whatsapp">WhatsApp</option>
                                                <option value="sms">SMS</option>
                                                <option value="email">Email</option>
                                            </select>
                                        </Field>
                                        <Field label="Anything we should know?" full error={errors.intake_notes}>
                                            <textarea placeholder="Allergies, hair type, preferences..." value={form.intake_notes} onChange={(e) => setForm({ ...form, intake_notes: e.target.value })} />
                                        </Field>
                                        <div className="bk-save-account v-field-full">
                                            <label className="bk-check">
                                                <input type="checkbox" checked={saveAccount} onChange={(e) => setSaveAccount(e.target.checked)} />
                                                <span>
                                                    <strong>Save my details and join {business.business_name}</strong>
                                                    <small>Next time, rebook in one tap. You sign in with your phone number.</small>
                                                </span>
                                            </label>
                                            {saveAccount && (
                                                <Field label="Choose a password" error={errors.password} hint="At least 8 characters.">
                                                    <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                                                </Field>
                                            )}
                                            <p className="v-hint">
                                                Already a client? <button type="button" className="bk-link" onClick={() => openAuth("signin")}>Sign in</button>
                                            </p>
                                        </div>
                                    </div>
                                    )}
                                    <div className="bk-actions">
                                        <button type="button" className="bk-back" onClick={() => setStep("time")}><ArrowLeft size={15} /> Change time</button>
                                        <button type="submit" className="v-btn" disabled={submitting || (!account && !form.full_name.trim())}>
                                            {submitting ? "Booking..." : deposit > 0 ? "Reserve my slot" : "Confirm booking"}
                                        </button>
                                    </div>
                                    <Policy business={business} />
                                </form>
                            )}

                            {step === "done" && booking && (
                                <div className="bk-success">
                                    <SuccessArt className="bk-success-art" />
                                    <h2 className="bkx-title">
                                        {booking.status === "confirmed" ? "You're booked!" : booking.status === "held" ? "Your slot is on hold" : "Request received"}
                                    </h2>
                                    <p className="bk-sub">
                                        {booking.status === "confirmed"
                                            ? "We've sent your confirmation. You'll get a reminder before your visit."
                                            : booking.status === "held"
                                              ? `Pay the deposit of ${formatMoney(booking.deposit_amount)} to confirm. ${business.business_name} will share how to pay.`
                                              : `${business.business_name} will confirm your booking shortly.`}
                                    </p>
                                    <dl className="bk-summary" style={{ textAlign: "left" }}>
                                        <div><dt>Service</dt><dd>{booking.service_name}</dd></div>
                                        <div><dt>When</dt><dd>{formatWhen(booking.start, timeZone, clock)}</dd></div>
                                        <div><dt>With</dt><dd>{booking.staff_name || "Our team"}</dd></div>
                                        <div><dt>Price</dt><dd>{formatMoney(booking.price)}</dd></div>
                                    </dl>
                                    <div className="bk-done-actions">
                                        <Link className="v-btn" to={`/manage/${booking.manage_token}`}>View or change booking</Link>
                                        {account && (
                                            <Link className="v-btn v-btn-ghost" to={`/book/${business.slug}/account`}>All my bookings</Link>
                                        )}
                                    </div>
                                    <p className="v-hint" style={{ marginTop: 12 }}>
                                        {account
                                            ? "Your bookings are saved to your account. Sign in any time to rebook in a tap."
                                            : "Save this link: you can reschedule or cancel from it."}
                                    </p>
                                </div>
                            )}

                            {step !== "done" && step !== "account" && <BookingOrnament theme={artTheme} className="bk-ornament" />}
                        </div>

                        {step !== "done" && (
                            <aside className="bkx-summary" aria-label="Appointment summary">
                                <h3>Appointment summary</h3>
                                {service ? (
                                    <div className="bkx-sum-service">
                                        {(() => {
                                            const look = serviceLook(service.service_name);
                                            const Icon = look.icon;
                                            return <span className={`bkx-svc-icon is-large tone-${look.tone}`}><Icon size={26} strokeWidth={1.5} /></span>;
                                        })()}
                                        <div>
                                            <strong>{service.service_name}</strong>
                                            <small><Clock size={13} /> {service.duration_minutes} min</small>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="bkx-sum-service is-empty">
                                        <span className="bkx-svc-icon is-large tone-sage"><CalendarPlus size={24} strokeWidth={1.5} /></span>
                                        <div><strong>No service yet</strong><small>Choose one to get started</small></div>
                                    </div>
                                )}
                                <dl className="bkx-sum-rows">
                                    <div>
                                        <dt>When?</dt>
                                        <dd className={slot ? "" : "is-muted"}><CalendarDays size={16} /> {slot ? formatWhen(slot.start, timeZone, clock) : "Select date & time"}</dd>
                                    </div>
                                    {business.staff.length > 1 && (
                                        <div>
                                            <dt>With</dt>
                                            <dd className={staffName ? "" : "is-muted"}><Users size={16} /> {staffName || "Anyone available"}</dd>
                                        </div>
                                    )}
                                    <div>
                                        <dt>For whom?</dt>
                                        <dd className={account || form.full_name.trim() ? "" : "is-muted"}><UserRound size={16} /> {account?.full_name || form.full_name.trim() || "You"}</dd>
                                    </div>
                                    {service && (
                                        <div className="bkx-sum-total">
                                            <dt>Price</dt>
                                            <dd>
                                                {formatMoney(service.price)}
                                                {deposit > 0 && <small>Deposit {formatMoney(deposit)} to hold your slot</small>}
                                            </dd>
                                        </div>
                                    )}
                                </dl>
                                {step === "service" && !closed && (
                                    <button type="button" className="v-btn bkx-continue" disabled={!service || service.bookable === false} onClick={() => service && continueFrom(service)}>
                                        Continue to date &amp; time <ArrowRight size={16} />
                                    </button>
                                )}
                                {step !== "service" && (
                                    <p className="bkx-sum-note">
                                        Free to reschedule or cancel online up to {business.policy.cancellation_window_hours} hours before.
                                    </p>
                                )}
                            </aside>
                        )}
                    </div>
                </div>

                {step === "service" && service && !closed && (
                    <div className="bkx-mobile-bar">
                        <div>
                            <strong>{service.service_name}</strong>
                            <small>{service.duration_minutes} min · {formatMoney(service.price)}</small>
                        </div>
                        <button type="button" className="v-btn" onClick={() => continueFrom(service)}>Continue <ArrowRight size={16} /></button>
                    </div>
                )}

                <WorkGallery
                    businessName={business.business_name}
                    photos={work}
                    canBook={(id) => !closed && step !== "done" && business.services.some((s) => s.id === id && s.bookable !== false)}
                    onBook={bookFromPhoto}
                />

                <BookingTrust businessName={business.business_name} changeHours={business.policy.cancellation_window_hours} />
                <BookingFooter business={shell} />
        </BookingShell>
    );
}

export function Policy({ business }: { business: Pick<PublicBusiness, "policy"> }) {
    const p = business.policy;
    return (
        <div className="bk-policy">
            You can cancel or reschedule online up to {p.cancellation_window_hours} hours before your appointment.
            {Number(p.cancellation_fee_percentage) > 0 && ` Late cancellations and missed appointments may be charged ${Number(p.cancellation_fee_percentage)}%.`}
            {p.late_arrival_grace_minutes > 0 && ` Please arrive on time; we can hold your slot for ${p.late_arrival_grace_minutes} minutes.`}
            {p.policy_notes && <><br />{p.policy_notes}</>}
        </div>
    );
}

export default BookingPage;
