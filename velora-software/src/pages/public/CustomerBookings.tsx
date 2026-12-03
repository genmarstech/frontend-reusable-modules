import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowRight, CalendarDays, History, LogOut, Phone, RotateCcw } from "lucide-react";

import { getPublicBusiness, mediaUrl } from "../../lib/api/bookings";
import { getCustomerSession, getMyBookings, joinBusiness, logoutCustomer } from "../../lib/api/customers";
import { handleApiError } from "../../lib/api/handleErrors";
import { formatMoney, formatWhen } from "../../lib/format";
import type { PublicBusiness } from "../../types/bookings";
import type { CustomerBooking, CustomerBookings as Bookings, CustomerSession } from "../../types/customers";
import { Alert, EmptyState, PageLoading, StatusBadge } from "../../components/ui";
import { BookingFooter, BookingShell } from "../../components/BookingShell";
import { serviceLook } from "../../lib/bookingLook";
import { BookingArt, LostArt } from "../../components/Illustrations";
import StatusPage from "../../components/StatusPage";
import { usePageMeta } from "../../lib/usePageMeta";
import { CustomerAuthForm } from "./CustomerAuth";
import "../../styles/dashboard.css";
import "../../styles/booking.css";
import "../../styles/booking-spa.css";

/** /book/<slug>/account: a customer's bookings at one business, with one-tap rebooking. */
function CustomerBookings() {
    const { businessRef = "" } = useParams<{ businessRef: string }>();
    const ref = businessRef.trim().toLowerCase();
    const navigate = useNavigate();
    const [business, setBusiness] = useState<PublicBusiness | null>(null);
    const [session, setSession] = useState<CustomerSession | null>(null);
    const [bookings, setBookings] = useState<Bookings | null>(null);
    const [loadError, setLoadError] = useState("");
    const [error, setError] = useState("");
    usePageMeta(business ? `My bookings · ${business.business_name}` : "My bookings");

    const load = useCallback(async (slug: string) => {
        try {
            setBookings(await getMyBookings(slug));
        } catch (err) {
            setError(handleApiError(err).message);
        }
    }, []);

    useEffect(() => {
        let active = true;
        Promise.all([getPublicBusiness(ref), getCustomerSession(ref)])
            .then(([b, s]) => {
                if (!active) return;
                setBusiness(b);
                setSession(s);
                if (s.authenticated && s.joined) load(b.slug);
                if (b.slug !== businessRef) navigate(`/book/${b.slug}/account`, { replace: true });
            })
            .catch(() => active && setLoadError("This booking page could not be found."));
        return () => {
            active = false;
        };
    }, [ref, businessRef, navigate, load]);

    const signedIn = (next: CustomerSession) => {
        setSession(next);
        if (business && next.authenticated && next.joined) load(business.slug);
    };

    if (loadError) {
        return (
            <StatusPage art={<LostArt />} title="Booking page not found" text="This link may have changed. Ask the business for their latest link.">
                <Link to="/" className="v-btn">Go to Velora</Link>
            </StatusPage>
        );
    }
    if (!business || !session) return <PageLoading label="Loading your bookings..." />;

    const logo = mediaUrl(business.business_logo);
    const timeZone = business.policy.timezone || "Africa/Nairobi";
    const account = session.authenticated ? session.account : null;

    const rebookLink = (b: { service: number; staff: number | null }) =>
        `/book/${business.slug}?rebook=${b.service}${b.staff ? `&staff=${b.staff}` : ""}`;

    const signOut = async () => {
        setSession(await logoutCustomer().catch(() => ({ authenticated: false, account: null, joined: false })));
        setBookings(null);
    };

    const join = async () => {
        try {
            setSession(await joinBusiness(business.slug));
            await load(business.slug);
        } catch (err) {
            setError(handleApiError(err).message);
        }
    };

    const shell = {
        name: business.business_name,
        slug: business.slug,
        logo,
        category: business.business_category,
        whatsappNumber: business.whatsapp_number,
        email: business.business_email,
    };

    const row = (b: CustomerBooking, past: boolean) => {
        const look = serviceLook(b.service_name);
        const Icon = look.icon;
        return (
            <li key={b.manage_token} className={`bkx-visit ${past ? "is-past" : ""}`}>
                <span className={`bkx-svc-icon tone-${look.tone}`}><Icon size={20} strokeWidth={1.6} /></span>
                <div className="bkx-visit-text">
                    <strong>{b.service_name}</strong>
                    <small><CalendarDays size={13} /> {formatWhen(b.start, timeZone, business.policy.time_format)}</small>
                    <small>{b.staff_name ? `with ${b.staff_name} · ` : ""}{formatMoney(b.price)}</small>
                </div>
                <div className="bkx-visit-side">
                    <StatusBadge status={b.status} />
                    {past ? (
                        b.rebook.available ? (
                            <Link className="v-btn v-btn-small" to={rebookLink(b.rebook)}>
                                <RotateCcw size={14} /> Book again
                            </Link>
                        ) : (
                            <small className="v-muted">No longer offered</small>
                        )
                    ) : (
                        <Link className="v-btn v-btn-small v-btn-ghost" to={`/manage/${b.manage_token}`}>Manage <ArrowRight size={14} /></Link>
                    )}
                </div>
            </li>
        );
    };

    const ready = account && session.joined && bookings;

    return (
        <BookingShell
            business={shell}
            chip={<><History size={15} /> My bookings</>}
            intro={account ? `Signed in as ${account.full_name} · ${account.phone_number}` : `Sign in to see and manage your bookings at ${business.business_name}.`}
            links={<Link to={`/book/${business.slug}`}>Our services</Link>}
            account={account && (
                <button type="button" className="bkx-pill" onClick={signOut}><LogOut size={15} /> <span>Sign out</span></button>
            )}
            cta={{ label: "New booking", to: `/book/${business.slug}` }}
        >
            <div className="bkx-card">
                {!account ? (
                    <div className="bkx-narrow">
                        <Alert>{error}</Alert>
                        <CustomerAuthForm
                            businessSlug={business.slug}
                            businessName={business.business_name}
                            initialMode="signin"
                            googleSignIn={session.google_sign_in}
                            googlePending={session.google_pending}
                            onDone={signedIn}
                            onCancel={() => navigate(`/book/${business.slug}`)}
                        />
                    </div>
                ) : !session.joined ? (
                    <div className="bkx-narrow">
                        <Alert>{error}</Alert>
                        <EmptyState
                            art={<BookingArt />}
                            title={`Join ${business.business_name}`}
                            text="You have a Velora account but have not booked here yet. Join to keep your bookings here in one place."
                            action={<button type="button" className="v-btn" onClick={join}>Join {business.business_name}</button>}
                        />
                    </div>
                ) : !ready ? (
                    <>
                        <Alert>{error}</Alert>
                        <PageLoading label="Loading your bookings..." />
                    </>
                ) : (
                    <div className="bkx-body">
                        <div className="bkx-main">
                            <Alert>{error}</Alert>
                            <h2 className="bkx-title">Upcoming</h2>
                            <p className="bkx-sub">
                                {bookings.upcoming.length
                                    ? `${bookings.upcoming.length} coming up. Open one to confirm, move or cancel it.`
                                    : "Nothing booked yet."}
                            </p>
                            {bookings.upcoming.length === 0 ? (
                                <div className="bkx-empty-card">
                                    <CalendarDays size={22} strokeWidth={1.5} />
                                    <span>No upcoming bookings. <Link to={`/book/${business.slug}`} className="bk-link">Book your next visit</Link></span>
                                </div>
                            ) : (
                                <ul className="bkx-visits">{bookings.upcoming.map((b) => row(b, false))}</ul>
                            )}

                            <h2 className="bkx-title bkx-title-gap">Past visits</h2>
                            <p className="bkx-sub">Ready to rebook in a tap.</p>
                            {bookings.past.length === 0 ? (
                                <div className="bkx-empty-card">
                                    <History size={22} strokeWidth={1.5} />
                                    <span>Your past visits will show here.</span>
                                </div>
                            ) : (
                                <ul className="bkx-visits">{bookings.past.map((b) => row(b, true))}</ul>
                            )}
                        </div>

                        <aside className="bkx-summary" aria-label="Your account">
                            <h3>Your account</h3>
                            <div className="bkx-sum-service">
                                <span className="bkx-svc-icon is-large tone-sage bkx-initial">{account.full_name.charAt(0)}</span>
                                <div>
                                    <strong>{account.full_name}</strong>
                                    <small><Phone size={13} /> {account.phone_number}</small>
                                </div>
                            </div>
                            {bookings.favourites.length > 0 && (
                                <div className="bkx-favs">
                                    <h4><RotateCcw size={14} /> Book again</h4>
                                    {bookings.favourites.map((f) => {
                                        const look = serviceLook(f.service_name);
                                        const Icon = look.icon;
                                        return (
                                            <Link key={`${f.service}-${f.staff}`} className="bkx-fav" to={rebookLink(f)}>
                                                <span className={`bkx-svc-icon tone-${look.tone}`}><Icon size={17} strokeWidth={1.6} /></span>
                                                <span>
                                                    <strong>{f.service_name}</strong>
                                                    <small>{f.staff_name ? `with ${f.staff_name} · ` : ""}{formatMoney(f.price)}</small>
                                                </span>
                                                <ArrowRight size={15} />
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                            <Link to={`/book/${business.slug}`} className="v-btn bkx-continue">
                                <CalendarDays size={16} /> New booking
                            </Link>
                        </aside>
                    </div>
                )}
            </div>

            <BookingFooter business={shell}>
                <Link to={`/book/${business.slug}`}>Back to {business.business_name}</Link>
                <br />
            </BookingFooter>
        </BookingShell>
    );
}

export default CustomerBookings;
