import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import {
    ArrowLeft,
    ArrowRight,
    Bell,
    CalendarCheck,
    CalendarClock,
    CalendarDays,
    CheckCircle2,
    Clock,
    Loader2,
    UserRound,
    Users,
    XCircle,
} from "lucide-react";

import {
    cancelManagedBooking,
    confirmManagedBooking,
    getManagedBooking,
    getPublicAvailability,
    getPublicAvailableDays,
    getPublicBusiness,
    mediaUrl,
    rescheduleManagedBooking,
    updateManagedPreferences,
} from "../../lib/api/bookings";
import { handleApiError } from "../../lib/api/handleErrors";
import { formatDateTime, formatDayLabel, formatMoney, formatTime, formatWhen, dayPeriod, todayIn, zoneLabel } from "../../lib/format";
import SlotPicker, { ClockToggle } from "../../components/SlotPicker";
import { useClock } from "../../lib/useClock";
import type { PublicBooking, PublicBusiness, Slot } from "../../types/bookings";
import { Alert, Field, PageLoading, StatusBadge } from "../../components/ui";
import { BookingFooter, BookingShell } from "../../components/BookingShell";
import { contactLinks, serviceLook } from "../../lib/bookingLook";
import { LostArt } from "../../components/Illustrations";
import StatusPage from "../../components/StatusPage";
import { usePageMeta } from "../../lib/usePageMeta";
import "../../styles/dashboard.css";
import "../../styles/booking.css";
import "../../styles/booking-spa.css";

type Mode = "view" | "reschedule" | "cancel";

function ManageBooking() {
    const { token = "" } = useParams<{ token: string }>();
    const [booking, setBooking] = useState<PublicBooking | null>(null);
    usePageMeta(booking ? `Your booking at ${booking.business_name}` : "Your booking");
    const [loadError, setLoadError] = useState("");
    const [mode, setMode] = useState<Mode>("view");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);

    const [date, setDate] = useState("");
    const [slots, setSlots] = useState<Slot[] | null>(null);
    const [clock, setClock] = useClock(booking?.policy?.time_format);
    const [newSlot, setNewSlot] = useState<Slot | null>(null);
    const [reason, setReason] = useState("");
    const [prefs, setPrefs] = useState<Record<string, boolean> | null>(null);
    const [days, setDays] = useState<{ date: string; available: number }[] | null>(null);
    // The business's public page gives the logo, category photo and WhatsApp link; the page works without it.
    const [business, setBusiness] = useState<PublicBusiness | null>(null);

    useEffect(() => {
        getManagedBooking(token)
            .then((b) => {
                setBooking(b);
                getPublicBusiness(b.business_slug || b.business_id).then(setBusiness).catch(() => undefined);
            })
            .catch(() => setLoadError("We could not find this booking. The link may be incomplete."));
    }, [token]);

    // Open days for a reschedule, like the booking page's day picker.
    useEffect(() => {
        if (!booking || mode !== "reschedule") return;
        let active = true;
        getPublicAvailableDays(booking.business_id, {
            service: booking.service_id,
            staff: booking.staff_id,
            from: todayIn(booking.policy?.timezone),
            days: 21,
        })
            .then((res) => {
                if (!active) return;
                setDays(res.days);
                setDate((current) => current || res.days.find((d) => d.available > 0)?.date || res.days[0]?.date || "");
            })
            .catch(() => {
                if (!active) return;
                setDays([]);
                setDate((current) => current || todayIn(booking.policy?.timezone));
            });
        return () => {
            active = false;
        };
    }, [booking, mode]);

    useEffect(() => {
        if (!booking || mode !== "reschedule" || !date) return;
        let active = true;
        getPublicAvailability(booking.business_id, { service: booking.service_id, staff: booking.staff_id, date })
            .then((res) => active && setSlots(res.slots.filter((s) => s.start !== booking.start)))
            .catch(() => active && setSlots([]));
        return () => {
            active = false;
        };
    }, [booking, mode, date]);

    const run = async (fn: () => Promise<PublicBooking>, success: string) => {
        setBusy(true);
        setError("");
        setMessage("");
        try {
            const updated = await fn();
            setBooking(updated);
            setMode("view");
            setNewSlot(null);
            setDays(null);
            setDate("");
            setSlots(null);
            setMessage(success);
        } catch (err) {
            setError(handleApiError(err).message);
        } finally {
            setBusy(false);
        }
    };

    if (loadError) {
        return (
            <StatusPage art={<LostArt />} title="We couldn’t find this booking" text="The link may be incomplete. Check the link in your confirmation message, or contact the business.">
                <Link to="/" className="v-btn">Go to Velora</Link>
            </StatusPage>
        );
    }

    if (!booking) {
        return (
<PageLoading label="Loading your booking..." />
        );
    }

    const tz = booking.policy?.timezone;
    const isOver = ["cancelled", "completed", "no_show"].includes(booking.status);
    const firstName = booking.customer_name.split(" ")[0];
    const shell = {
        name: booking.business_name,
        slug: booking.business_slug || String(booking.business_id),
        logo: business ? mediaUrl(business.business_logo) : null,
        category: business?.business_category,
        whatsappNumber: business?.whatsapp_number,
        email: business?.business_email,
    };
    const { whatsapp } = contactLinks(shell);
    const look = serviceLook(booking.service_name);
    const ServiceIcon = look.icon;
    const headline =
        booking.status === "cancelled"
            ? "This booking is cancelled"
            : booking.status === "completed"
              ? "Thanks for visiting"
              : booking.status === "no_show"
                ? "This booking was missed"
                : `See you on ${new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: tz }).format(new Date(booking.start))} at ${formatTime(booking.start, tz, clock)}`;

    return (
        <BookingShell
            business={shell}
            chip={<><CalendarCheck size={15} /> Your booking</>}
            intro={`Hi ${firstName}, here are your appointment details. You can confirm, move or cancel it here.`}
            links={<Link to={`/book/${shell.slug}`}>Our services</Link>}
            cta={{ label: "Book again", to: `/book/${shell.slug}` }}
        >
            <div className="bkx-card">
                <div className="bkx-card-head">
                    <div>
                        <span className="bkx-eyebrow">Appointment</span>
                        <h2 className="bkx-title">{mode === "reschedule" ? "Pick a new date & time" : mode === "cancel" ? "Cancel this booking?" : headline}</h2>
                    </div>
                    <StatusBadge status={booking.status} />
                </div>

                <div className="bkx-body">
                    <div className="bkx-main">
                        <Alert>{error}</Alert>
                        <Alert kind="success">{message}</Alert>

                        {booking.status === "held" && (
                            <Alert kind="info">
                                Your slot is on hold until{" "}
                                {booking.hold_expires_at ? formatTime(booking.hold_expires_at, tz, clock) : "the deposit arrives"}. Pay the deposit of{" "}
                                {formatMoney(booking.deposit_amount)} to confirm it.
                            </Alert>
                        )}
                        {Number(booking.cancellation_fee) > 0 && (
                            <Alert kind="info">A fee of {formatMoney(booking.cancellation_fee)} applies to this booking.</Alert>
                        )}

                        {mode === "view" && (
                            <>
                                <p className="bkx-sub">
                                    {isOver
                                        ? `${booking.service_name} at ${booking.business_name}. Book again any time.`
                                        : `${booking.service_name} at ${booking.business_name}, ${formatWhen(booking.start, tz, clock)}.`}
                                </p>
                                {!isOver && (
                                    <div className="bkx-services bkx-actions-grid">
                                        {booking.can_confirm && (
                                            <button type="button" className="bkx-svc" disabled={busy} onClick={() => run(() => confirmManagedBooking(token), "Thanks, your booking is confirmed.")}>
                                                <span className="bkx-svc-icon tone-sage"><CheckCircle2 size={20} strokeWidth={1.6} /></span>
                                                <span className="bkx-svc-text"><strong>I'll be there</strong><small>Let {booking.business_name} know you're coming</small></span>
                                            </button>
                                        )}
                                        {booking.can_reschedule && (
                                            <button type="button" className="bkx-svc" onClick={() => { setMode("reschedule"); setError(""); setMessage(""); }}>
                                                <span className="bkx-svc-icon tone-gold"><CalendarClock size={20} strokeWidth={1.6} /></span>
                                                <span className="bkx-svc-text"><strong>Reschedule</strong><small>Move it to another open time</small></span>
                                            </button>
                                        )}
                                        {booking.can_cancel && (
                                            <button type="button" className="bkx-svc" onClick={() => { setMode("cancel"); setError(""); setMessage(""); }}>
                                                <span className="bkx-svc-icon tone-blush"><XCircle size={20} strokeWidth={1.6} /></span>
                                                <span className="bkx-svc-text"><strong>Cancel</strong><small>Free up the slot for someone else</small></span>
                                            </button>
                                        )}
                                    </div>
                                )}
                                {!isOver && !booking.can_cancel && !booking.can_reschedule && (
                                    <div className="bk-closed">
                                        <strong>Online changes are closed for this booking.</strong>
                                        <span>
                                            They close {booking.policy?.cancellation_window_hours} hours before the appointment. Please contact {booking.business_name}
                                            {whatsapp && <> on <a href={whatsapp} target="_blank" rel="noreferrer">WhatsApp</a></>}.
                                        </span>
                                    </div>
                                )}
                                {isOver && (
                                    <Link className="v-btn bkx-inline-btn" to={`/book/${shell.slug}`}>
                                        Book {booking.service_name} again <ArrowRight size={16} />
                                    </Link>
                                )}
                            </>
                        )}

                        {mode === "reschedule" && (
                            <>
                                <p className="bkx-sub bkx-sub-clock">
                                    <span>Times are {booking.business_name}'s local time ({zoneLabel(tz)}). Your current time stays booked until you move it.</span>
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
                                                <button key={d.date} type="button" className={`bk-day ${date === d.date ? "active" : ""}`} onClick={() => { if (d.date !== date) { setDate(d.date); setSlots(null); setNewSlot(null); } }}>
                                                    <small>{dt.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" })}</small>
                                                    <strong>{dd}</strong>
                                                    <em>{d.available ? `${d.available} open` : "Full"}</em>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                                {date && (
                                    <>
                                        <h3 className="bkx-day-title">{formatDayLabel(date)}</h3>
                                        {slots === null ? (
                                            <div className="v-loading"><Loader2 size={18} className="v-spin" /> Loading times...</div>
                                        ) : slots.length === 0 ? (
                                            <p className="bkx-empty">No open times on this day. Try another day.</p>
                                        ) : (
                                            <SlotPicker slots={slots} selected={newSlot?.start} onPick={setNewSlot} timeZone={tz} clock={clock} />
                                        )}
                                    </>
                                )}
                                <div className="bk-actions">
                                    <button type="button" className="bk-back" onClick={() => { setMode("view"); setNewSlot(null); }}><ArrowLeft size={15} /> Keep current time</button>
                                    <button
                                        type="button"
                                        className="v-btn"
                                        disabled={!newSlot || busy}
                                        onClick={() => newSlot && run(() => rescheduleManagedBooking(token, newSlot.start, booking.staff_id), "Your booking has been moved.")}
                                    >
                                        {newSlot ? `Move to ${formatDayLabel(date)}, ${formatTime(newSlot.start, tz, clock)}` : "Pick a time"}
                                    </button>
                                </div>
                            </>
                        )}

                        {mode === "cancel" && (
                            <>
                                <p className="bkx-sub">
                                    Your {booking.service_name} on {formatWhen(booking.start, tz, clock)} will be cancelled and the time freed up.
                                    {Number(booking.cancellation_fee) > 0 && ` A fee of ${formatMoney(booking.cancellation_fee)} applies.`}
                                </p>
                                <div className="v-form-grid">
                                    <Field label="Reason (optional)" full>
                                        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="It helps the business plan better" />
                                    </Field>
                                </div>
                                <div className="bk-actions">
                                    <button type="button" className="bk-back" onClick={() => setMode("view")}><ArrowLeft size={15} /> Keep my booking</button>
                                    <button type="button" className="v-btn v-btn-danger" disabled={busy} onClick={() => run(() => cancelManagedBooking(token, reason), "Your booking has been cancelled.")}>
                                        Cancel booking
                                    </button>
                                </div>
                            </>
                        )}

                        {mode === "view" && (
                            <section className="bkx-prefs">
                                <h3><Bell size={16} /> Message preferences</h3>
                                {prefs === null ? (
                                    <p>
                                        You get your confirmation and reminders by message.{" "}
                                        <button type="button" className="bk-link" onClick={() => setPrefs({ opt_out_email: false, opt_out_sms: false, opt_out_whatsapp: false })}>
                                            Choose which messages you get
                                        </button>
                                    </p>
                                ) : (
                                    <>
                                        <div className="bkx-pref-row">
                                            {(["email", "sms", "whatsapp"] as const).map((c) => (
                                                <label className="bkx-pref" key={c}>
                                                    <input type="checkbox" checked={!prefs[`opt_out_${c}`]} onChange={(e) => setPrefs({ ...prefs, [`opt_out_${c}`]: !e.target.checked })} />
                                                    {{ email: "Email", sms: "SMS", whatsapp: "WhatsApp" }[c]}
                                                </label>
                                            ))}
                                        </div>
                                        <button
                                            type="button"
                                            className="v-btn v-btn-small"
                                            onClick={async () => {
                                                try {
                                                    await updateManagedPreferences(token, prefs);
                                                    setMessage("Your message preferences are saved.");
                                                } catch (err) {
                                                    setError(handleApiError(err).message);
                                                }
                                            }}
                                        >
                                            Save preferences
                                        </button>
                                    </>
                                )}
                            </section>
                        )}

                        {booking.policy?.policy_notes && <div className="bk-policy">{booking.policy.policy_notes}</div>}
                    </div>

                    <aside className="bkx-summary" aria-label="Appointment summary">
                        <h3>Appointment summary</h3>
                        <div className="bkx-sum-service">
                            <span className={`bkx-svc-icon is-large tone-${look.tone}`}><ServiceIcon size={26} strokeWidth={1.5} /></span>
                            <div>
                                <strong>{booking.service_name}</strong>
                                <small><Clock size={13} /> {booking.duration_minutes} min</small>
                            </div>
                        </div>
                        <dl className="bkx-sum-rows">
                            <div>
                                <dt>When?</dt>
                                <dd className={mode === "reschedule" && newSlot ? "is-struck" : ""}><CalendarDays size={16} /> {formatDateTime(booking.start, tz, clock)} – {formatTime(booking.end, tz, clock)} · {dayPeriod(booking.start, tz)}</dd>
                                {mode === "reschedule" && newSlot && (
                                    <dd className="is-new"><ArrowRight size={16} /> {formatDayLabel(date)}, {formatTime(newSlot.start, tz, clock)} · {dayPeriod(newSlot.start, tz)}</dd>
                                )}
                            </div>
                            <div>
                                <dt>With</dt>
                                <dd><Users size={16} /> {booking.staff_name || "Our team"}</dd>
                            </div>
                            <div>
                                <dt>For whom?</dt>
                                <dd><UserRound size={16} /> {booking.customer_name}</dd>
                            </div>
                            <div className="bkx-sum-total">
                                <dt>Price</dt>
                                <dd>
                                    {formatMoney(booking.price)}
                                    {Number(booking.deposit_amount) > 0 && (
                                        <small>
                                            Deposit {formatMoney(booking.deposit_amount)} {booking.deposit_paid ? "paid" : "due"} · balance {formatMoney(booking.balance_due)}
                                        </small>
                                    )}
                                </dd>
                            </div>
                        </dl>
                        {!isOver && (
                            <p className="bkx-sum-note">
                                You can change or cancel online up to {booking.policy?.cancellation_window_hours} hours before.
                                {booking.policy && booking.policy.max_reschedules > 0 && ` Up to ${booking.policy.max_reschedules} reschedules.`}
                            </p>
                        )}
                    </aside>
                </div>
            </div>

            <BookingFooter business={shell}>
                <Link to={`/book/${shell.slug}`}>Book another appointment at {booking.business_name}</Link>
                <br />
            </BookingFooter>
        </BookingShell>
    );
}

export default ManageBooking;
