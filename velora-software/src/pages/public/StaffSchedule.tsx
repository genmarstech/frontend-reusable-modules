import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { BellRing, BellOff, CalendarDays, Clock, Lock, MapPin, NotebookPen, RefreshCw } from "lucide-react";

import { getStaffSchedule, mediaUrl } from "../../lib/api/bookings";
import { formatDayLabel, formatTime } from "../../lib/format";
import type { StaffSchedule as Schedule, StaffScheduleBooking } from "../../types/bookings";
import { PageLoading, StatusBadge } from "../../components/ui";
import { BookingFooter, BookingShell } from "../../components/BookingShell";
import { serviceLook } from "../../lib/bookingLook";
import { LostArt } from "../../components/Illustrations";
import StatusPage from "../../components/StatusPage";
import { usePageMeta } from "../../lib/usePageMeta";
import "../../styles/dashboard.css";
import "../../styles/booking.css";
import "../../styles/booking-spa.css";

/** The local date (YYYY-MM-DD) an ISO time falls on in the business's time zone. */
function dayOf(iso: string, timeZone: string) {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

function addDays(isoDate: string, days: number) {
    const [y, m, d] = isoDate.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/**
 * /team/<token>: one staff member's own bookings, from the private link in
 * their WhatsApp alerts. Read-only; the owner manages everything on the dashboard.
 */
function StaffSchedule() {
    const { token = "" } = useParams<{ token: string }>();
    const [data, setData] = useState<Schedule | null>(null);
    const [loadError, setLoadError] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    usePageMeta(data ? `${data.staff_name.split(" ")[0]}'s bookings · ${data.business_name}` : "Your bookings");

    useEffect(() => {
        const fetchNow = () => getStaffSchedule(token).then(setData).catch(() => setLoadError(true));
        fetchNow();
        // Stay current on a phone left open at the front desk.
        const timer = window.setInterval(fetchNow, 120_000);
        return () => window.clearInterval(timer);
    }, [token]);

    const refresh = () => {
        setRefreshing(true);
        getStaffSchedule(token)
            .then(setData)
            .catch(() => setLoadError(true))
            .finally(() => setRefreshing(false));
    };

    const timeZone = data?.timezone || "Africa/Nairobi";
    const clock = data?.time_format === "24h" ? "24h" : "12h";
    const groups = useMemo(() => {
        const byDay = new Map<string, StaffScheduleBooking[]>();
        for (const b of data?.bookings || []) {
            const key = dayOf(b.start, timeZone);
            byDay.set(key, [...(byDay.get(key) || []), b]);
        }
        return [...byDay.entries()];
    }, [data, timeZone]);

    if (loadError) {
        return (
            <StatusPage
                art={<LostArt />}
                title="This link no longer works"
                text="Your manager may have sent you a new one. Ask them for your latest bookings link."
            >
                <Link to="/" className="v-btn">Go to Velora</Link>
            </StatusPage>
        );
    }
    if (!data) return <PageLoading label="Loading your bookings..." />;

    const shell = {
        name: data.business_name,
        slug: data.business_slug,
        logo: mediaUrl(data.business_logo),
        category: data.business_category,
    };
    const first = data.staff_name.split(" ")[0];
    const tomorrow = addDays(data.today, 1);
    const weekEnd = addDays(data.today, 7);
    const todayCount = data.bookings.filter((b) => dayOf(b.start, timeZone) === data.today && b.status !== "completed" && b.status !== "no_show").length;
    const weekCount = data.bookings.filter((b) => dayOf(b.start, timeZone) < weekEnd).length;
    const dayTitle = (day: string) =>
        day === data.today ? "Today" : day === tomorrow ? "Tomorrow" : formatDayLabel(day);

    return (
        <BookingShell
            business={shell}
            chip={<><CalendarDays size={15} /> Your bookings</>}
            title={`Hi ${first}`}
            intro={
                todayCount
                    ? `You have ${todayCount} ${todayCount === 1 ? "appointment" : "appointments"} today at ${data.business_name}.`
                    : `Nothing booked for you today at ${data.business_name}.`
            }
            account={
                <button type="button" className="bkx-pill" onClick={refresh} disabled={refreshing}>
                    <RefreshCw size={15} /> <span>{refreshing ? "Refreshing" : "Refresh"}</span>
                </button>
            }
        >
            <div className="bkx-card">
                <div className="bkx-body">
                    <div className="bkx-main">
                        {groups.length === 0 ? (
                            <>
                                <h2 className="bkx-title">Coming up</h2>
                                <p className="bkx-sub">Bookings made for you will show here.</p>
                                <div className="bkx-empty-card">
                                    <CalendarDays size={22} strokeWidth={1.5} />
                                    <span>No bookings for you yet. We will message you on WhatsApp when one comes in.</span>
                                </div>
                            </>
                        ) : (
                            groups.map(([day, items], index) => (
                                <section key={day}>
                                    <h2 className={`bkx-title ${index ? "bkx-title-gap" : ""}`}>{dayTitle(day)}</h2>
                                    <p className="bkx-sub">
                                        {day === data.today || day === tomorrow ? `${formatDayLabel(day)} · ` : ""}
                                        {items.length} {items.length === 1 ? "appointment" : "appointments"}
                                    </p>
                                    <ul className="bkx-visits">
                                        {items.map((b) => {
                                            const look = serviceLook(b.service_name);
                                            const Icon = look.icon;
                                            const done = b.status === "completed" || b.status === "no_show";
                                            return (
                                                <li key={b.id} className={`bkx-visit ${done ? "is-past" : ""}`}>
                                                    <span className={`bkx-svc-icon tone-${look.tone}`}><Icon size={20} strokeWidth={1.6} /></span>
                                                    <div className="bkx-visit-text">
                                                        <strong>{formatTime(b.start, timeZone, clock)} · {b.service_name}</strong>
                                                        <small>{b.customer_name}</small>
                                                        <small><Clock size={13} /> {b.duration_minutes} min, until {formatTime(b.end, timeZone, clock)}</small>
                                                        {b.location && <small><MapPin size={13} /> {b.location}</small>}
                                                        {b.notes && <small><NotebookPen size={13} /> {b.notes}</small>}
                                                    </div>
                                                    <div className="bkx-visit-side">
                                                        <StatusBadge status={b.status} />
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </section>
                            ))
                        )}
                    </div>

                    <aside className="bkx-summary" aria-label="About this page">
                        <h3>Your schedule</h3>
                        <div className="bkx-sum-service">
                            <span className="bkx-svc-icon is-large tone-sage bkx-initial">{data.staff_name.charAt(0)}</span>
                            <div>
                                <strong>{data.staff_name}</strong>
                                <small>{data.business_name}</small>
                            </div>
                        </div>
                        <dl className="staff-sched-stats">
                            <div><dt>Today</dt><dd>{todayCount}</dd></div>
                            <div><dt>Next 7 days</dt><dd>{weekCount}</dd></div>
                        </dl>
                        <p className="staff-sched-note">
                            {data.whatsapp_alerts ? <BellRing size={15} /> : <BellOff size={15} />}
                            <span>
                                {data.whatsapp_alerts
                                    ? "You get a WhatsApp message when a booking is made for you, moved or cancelled."
                                    : "WhatsApp alerts are off. Ask your manager to add your number on the Team page."}
                            </span>
                        </p>
                        <p className="staff-sched-note">
                            <Lock size={15} />
                            <span>This link is only for you. It shows your own bookings; your manager sees and manages all of them.</span>
                        </p>
                    </aside>
                </div>
            </div>

            <BookingFooter business={shell} />
        </BookingShell>
    );
}

export default StaffSchedule;
