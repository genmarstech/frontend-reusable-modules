import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from "react-router";
import {
    BarChart3,
    Bell,
    CalendarDays,
    ChevronDown,
    Clock3,
    CreditCard,
    ExternalLink,
    LayoutGrid,
    LifeBuoy,
    Link2,
    LogOut,
    Megaphone,
    Menu,
    MessagesSquare,
    Scissors,
    Settings,
    Images,
    UserRound,
    Users,
    Wallet,
    CalendarClock,
} from "lucide-react";

import { getBusiness, getBusinessStaff, getMyBusiness, getServices } from "../../lib/api/auth";
import {
    getBookings,
    getBookingsSeenAt,
    getNotifications,
    getPolicy,
    mediaUrl,
    publicBookingUrl,
} from "../../lib/api/bookings";
import { useAuth } from "../../context/auth-context";
import { PlanReminder } from "../../components/PlanReminder";
import { EarlyAccessTag } from "../../components/EarlyAccessTag";
import { useBilling } from "../../context/billing-context";
import { planNotice } from "../../lib/plans";
import type { Business } from "../../types/business";
import { CATEGORY_LABELS } from "../../types/business";
import { clientWord } from "../../lib/businessTypes";
import type { Booking, BookingPolicy } from "../../types/bookings";
import type { Service } from "../../types/services";
import type { Staff } from "../../types/staff";
import type { DashboardContext } from "./dashboard-context";
import { Avatar, PageLoading, Spinner } from "../../components/ui";
import { BudSprig } from "../../components/Decor";
import { formatDateTime, setDefaultClock, timeAgo } from "../../lib/format";
import { SUPPORT, supportTelHref } from "../../lib/support";
import { Logo } from "../../components/Brand";
import { LostArt } from "../../components/Illustrations";
import StatusPage from "../../components/StatusPage";
import { usePageMeta } from "../../lib/usePageMeta";
import { WhatsNewDialog } from "../../components/WhatsNew";
import { APP_VERSION } from "../../lib/version";

import { rememberLastBusiness } from "../../lib/lastBusiness";
import "../DashboardOverview.css";
import "../../styles/dashboard.css";
import "../../styles/dashboard-refresh.css";
import { copyText } from "../../lib/dialogs";
import { unreadSupport } from "../../lib/api/ops";
import { setErrorContext } from "../../lib/errorReporting";

const NAV = [
    { to: "overview", label: "Overview", icon: LayoutGrid },
    { to: "bookings", label: "Bookings", icon: CalendarDays },
    { to: "customers", label: "Customers", icon: UserRound },
    { section: "Business operations" },
    { to: "services", label: "Services", icon: Scissors },
    { to: "work", label: "Our work", icon: Images },
    { to: "team", label: "Team", icon: Users },
    { to: "schedule", label: "Schedule", icon: Clock3 },
    { to: "channels", label: "Channels", icon: MessagesSquare },
    { to: "payments", label: "Payments", icon: CreditCard },
    { section: "Insights" },
    { to: "analytics", label: "Analytics", icon: BarChart3 },
    { to: "notifications", label: "Notifications", icon: Bell },
    { to: "settings", label: "Settings", icon: Settings },
    { to: "plan", label: "Plan & billing", icon: Wallet },
    { to: "support", label: "Support", icon: LifeBuoy },
] as const;

const isNumericRef = (ref: string) => /^\d+$/.test(ref);

/** The same page and query, for the business's slug: /dashboard/6/bookings?x -> /dashboard/glow-salon/bookings?x */
function dashboardPathFor(slug: string) {
    const { pathname, search, hash } = window.location;
    const rest = pathname.split("/").slice(3).join("/");
    return `/dashboard/${encodeURIComponent(slug)}${rest ? `/${rest}` : ""}${search}${hash}`;
}

function DashboardLayout() {
    // The URL names the business by its booking-link slug (/dashboard/glow-salon/overview).
    // Older numeric links (/dashboard/6/overview) still open and are switched to the slug.
    // Either way the server only returns businesses this account owns.
    const { businessRef = "" } = useParams<{ businessRef: string }>();
    const navigate = useNavigate();
    const { logout, user } = useAuth();

    // Slug -> id, found among this account's businesses. Set from async results and
    // events only, so the id below can be worked out during render.
    const [resolved, setResolved] = useState<{ ref: string; id: number | null }>({ ref: "", id: null });
    const [business, setBusinessState] = useState<Business | null>(null);
    const numericRef = isNumericRef(businessRef);
    const id: number | null = numericRef
        ? Number(businessRef)
        : business?.slug === businessRef
          ? business.id
          : resolved.ref === businessRef
            ? resolved.id
            : null;
    const validId = id !== null && Number.isInteger(id) && id > 0;
    const refError = !numericRef && resolved.ref === businessRef && resolved.id === null;
    const [policy, setPolicy] = useState<BookingPolicy | null>(null);
    const [services, setServices] = useState<Service[]>([]);
    const [staff, setStaff] = useState<Staff[]>([]);
    const [error, setError] = useState("");
    const [navOpen, setNavOpen] = useState(false);
    const [newBookings, setNewBookings] = useState<Booking[]>([]);
    const [failedMessages, setFailedMessages] = useState(0);
    const [supportReplies, setSupportReplies] = useState(0);
    const { pathname } = useLocation();

    // Errors hit in here are filed under this business in the admin console.
    useEffect(() => {
        setErrorContext({ business: id ?? undefined });
        return () => setErrorContext({ business: undefined });
    }, [id]);

    // Badge on "Support": replies from the Velora team not read yet.
    useEffect(() => {
        let active = true;
        const check = () => unreadSupport().then((r) => active && setSupportReplies(r.unread)).catch(() => undefined);
        check();
        const timer = setInterval(check, 120_000);
        window.addEventListener("velora:support-changed", check);
        return () => {
            active = false;
            clearInterval(timer);
            window.removeEventListener("velora:support-changed", check);
        };
    }, []);

    // Which of this account's businesses the slug in the URL points to.
    const needsLookup = !numericRef && business?.slug !== businessRef && resolved.ref !== businessRef;
    useEffect(() => {
        if (!needsLookup) return;
        let active = true;
        getMyBusiness()
            .then((list) => {
                const match = (Array.isArray(list) ? list : []).find((b) => b.slug === businessRef);
                if (active) setResolved({ ref: businessRef, id: match ? match.id : null });
            })
            .catch(() => active && setResolved({ ref: businessRef, id: null }));
        return () => {
            active = false;
        };
    }, [needsLookup, businessRef]);

    // Old numeric link: once the business is loaded, show its slug in the address bar instead.
    useEffect(() => {
        if (business?.slug && numericRef && business.id === Number(businessRef)) {
            navigate(dashboardPathFor(business.slug), { replace: true });
        }
    }, [business, businessRef, numericRef, navigate]);

    // The owner changed the booking link in Settings: follow it in the address bar.
    const setBusiness = useCallback(
        (next: Business) => {
            setBusinessState(next);
            setResolved({ ref: next.slug, id: next.id });
            if (next.slug && next.slug !== businessRef) navigate(dashboardPathFor(next.slug), { replace: true });
        },
        [businessRef, navigate]
    );

    // Tab title: "Bookings · Glow Salon · Velora"
    const section = pathname.split("/")[3] || "overview";
    const sectionLabel = NAV.find((item) => "to" in item && item.to === section);
    usePageMeta(
        [
            section === "customers" && business
                ? clientWord(business, { capital: true })
                : sectionLabel && "label" in sectionLabel
                  ? sectionLabel.label
                  : "Dashboard",
            business?.business_name,
        ]
            .filter(Boolean)
            .join(" · ")
    );

    useEffect(() => {
        if (!validId || id === null) return;
        let active = true;
        Promise.all([getBusiness(id), getPolicy(id), getServices(id), getBusinessStaff(id)])
            .then(([b, p, s, t]) => {
                if (!active) return;
                setBusinessState(b);
                rememberLastBusiness(b.slug);
                setPolicy(p);
                setServices(s);
                setStaff(t);
            })
            .catch((err) => {
                console.error("Dashboard load failed:", err);
                if (active) setError("We could not open this business. It may not exist or belong to another account.");
            });
        return () => {
            active = false;
        };
    }, [id, validId]);

    // Badge on "Bookings": online bookings made since the owner last looked.
    useEffect(() => {
        if (!validId || id === null) return;
        let active = true;
        const check = () => {
            const since = getBookingsSeenAt(id) || new Date(Date.now() - 7 * 86400000).toISOString();
            getBookings(id, { channel: "online", booked_since: since, ordering: "-created_at", limit: 100 })
                .then((rows) => active && setNewBookings(rows))
                .catch(() => undefined);
            // Messages that failed in the last 30 days need a look (retry or fix the address).
            getNotifications(id, { status: "failed" })
                .then((rows) => {
                    const cutoff = Date.now() - 30 * 86400000;
                    if (active) setFailedMessages(rows.filter((n) => new Date(n.created_at).getTime() > cutoff).length);
                })
                .catch(() => undefined);
        };
        check();
        const timer = setInterval(check, 60_000);
        const onSeen = () => setNewBookings([]);
        window.addEventListener("velora:bookings-seen", onSeen);
        return () => {
            active = false;
            clearInterval(timer);
            window.removeEventListener("velora:bookings-seen", onSeen);
        };
    }, [id, validId]);

    // Phone menu: close with Escape and stop the page behind it from scrolling.
    useEffect(() => {
        if (!navOpen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setNavOpen(false);
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", onKey);
        };
    }, [navOpen]);

    const reloadServices = useCallback(async () => {
        if (id) setServices(await getServices(id));
    }, [id]);

    const reloadStaff = useCallback(async () => {
        if (id) setStaff(await getBusinessStaff(id));
    }, [id]);

    const handleLogout = async () => {
        await logout();
        navigate("/login", { replace: true });
    };

    const copyBookingLink = useCallback(async () => {
        const url = publicBookingUrl(business?.slug || String(id));
        return copyText(url, "Copy your booking link");
    }, [business?.slug, id]);

    const notFound = refError || (isNumericRef(businessRef) && !validId);
    if (notFound || error) {
        return (
            <StatusPage
                art={<LostArt />}
                title="We couldn’t open this business"
                text={
                    notFound
                        ? "That link does not point to one of your businesses."
                        : error
                }
            >
                <Link to="/businesses" className="v-btn">Back to your businesses</Link>
            </StatusPage>
        );
    }

    if (!validId || !business || !policy || business.id !== id) {
        return <PageLoading label="Loading your workspace..." />;
    }

    // Every time in the dashboard follows the business's 12/24-hour setting.
    setDefaultClock(policy.time_format);

    const accountActions = (
        <AccountActions
            name={user?.name || business.business_name}
            email={user?.email || ""}
            slug={business.slug}
            base={`/dashboard/${encodeURIComponent(business.slug || String(business.id))}`}
            newBookings={newBookings}
            failedMessages={failedMessages}
            timeZone={policy.timezone}
            onCopyLink={copyBookingLink}
            onLogout={handleLogout}
        />
    );

    const context: DashboardContext = {
        business,
        policy,
        services,
        staff,
        timeZone: policy.timezone,
        reloadServices,
        reloadStaff,
        setPolicy,
        setBusiness,
        accountActions,
        copyBookingLink,
    };

    const logo = mediaUrl(business.business_logo);

    return (
        <div className={`v-shell ${navOpen ? "nav-open" : ""}`}>
            {navOpen && (
                <button
                    type="button"
                    className="v-nav-backdrop"
                    aria-label="Close menu"
                    onClick={() => setNavOpen(false)}
                />
            )}
            <aside className="v-sidebar" id="v-sidebar" aria-label="Dashboard navigation">
                <Link to="/" className="v-sidebar-logo" aria-label="Velora home">
                    <Logo />
                </Link>

                <Link to="/businesses" className="v-business-switch" title="Switch business">
                    <div className="v-business-avatar">
                        {logo ? <img src={logo} alt="" /> : business.business_name.charAt(0).toUpperCase()}
                    </div>
                    <div className="v-business-switch-text">
                        <strong>{business.business_name}</strong>
                        <small>
                            {business.business_type_label || CATEGORY_LABELS[business.business_category] || business.business_category_label} · Switch
                            <ChevronDown size={12} aria-hidden="true" />
                        </small>
                    </div>
                </Link>

                <EarlyAccessTag className="v-early-access-sidebar" />

                <nav className="v-nav" onClick={() => setNavOpen(false)}>
                    {NAV.map((item) =>
                        "section" in item ? (
                            <div className="v-nav-label" key={item.section}>
                                {item.section}
                            </div>
                        ) : (
                            <NavLink key={item.to} to={item.to}>
                                <item.icon />
                                {item.to === "customers" ? clientWord(business, { capital: true }) : item.label}
                                {item.to === "bookings" && newBookings.length > 0 && (
                                    <span className="v-nav-badge" aria-label={`${newBookings.length} new`}>
                                        {newBookings.length > 99 ? "99+" : newBookings.length}
                                    </span>
                                )}
                                {item.to === "support" && supportReplies > 0 && (
                                    <span className="v-nav-badge" aria-label={`${supportReplies} new replies`}>
                                        {supportReplies}
                                    </span>
                                )}
                                {item.to === "notifications" && failedMessages > 0 && (
                                    <span className="v-nav-badge" aria-label={`${failedMessages} failed`}>
                                        {failedMessages > 99 ? "99+" : failedMessages}
                                    </span>
                                )}
                            </NavLink>
                        )
                    )}
                </nav>

                <div className="v-sidebar-footer">
                    <div className="v-help-card">
                        <BudSprig />
                        <strong>Need help?</strong>
                        <p>
                            Call or WhatsApp us on{" "}
                            <a className="v-help-phone" href={supportTelHref}>
                                {SUPPORT.phoneDisplay}
                            </a>
                            , or watch the tutorials.
                        </p>
                        <Link className="v-btn v-btn-pill v-btn-small" to="/help">
                            Get help
                        </Link>
                    </div>
                    <button type="button" className="v-logout" onClick={handleLogout}>
                        <LogOut size={17} aria-hidden="true" /> Log out
                    </button>
                    <Link to="/whats-new" className="v-version" title="What’s new in Velora">
                        Velora {APP_VERSION} · What’s new
                    </Link>
                </div>
            </aside>

            <div className="v-main">
                <div className="v-mobile-bar">
                    <Link to="/" className="v-sidebar-logo" aria-label="Velora home">
                        <Logo />
                    </Link>
                    <div className="v-mobile-bar-actions">
                        {/* On phones and tablets the bell and profile live up here, not under each page title. */}
                        {accountActions}
                        <button
                            type="button"
                            className="v-icon-button"
                            onClick={() => setNavOpen(!navOpen)}
                            aria-label={navOpen ? "Close menu" : "Open menu"}
                            aria-expanded={navOpen}
                            aria-controls="v-sidebar"
                        >
                            <Menu size={18} />
                        </button>
                    </div>
                </div>
                <main className="v-content">
                    <Suspense fallback={<Spinner label="Loading..." />}>
                        {/* Overview shows the same notice as a card of its own. */}
                        {!pathname.endsWith("/overview") && <PlanReminder payTo="plan" />}
                        <div className="page-transition" key={pathname}>
                            <Outlet context={context} />
                        </div>
                        <WhatsNewDialog
                            base={`/dashboard/${encodeURIComponent(business.slug || String(business.id))}`}
                            ownerName={user?.name || ""}
                            bookingUrl={publicBookingUrl(business.slug || String(business.id))}
                        />
                    </Suspense>
                </main>
            </div>
        </div>
    );
}

/** Notifications bell and profile menu, shown at the right of each page header. */
function AccountActions({
    name,
    email,
    slug,
    base,
    newBookings,
    failedMessages,
    timeZone,
    onCopyLink,
    onLogout,
}: {
    name: string;
    email: string;
    slug: string;
    /** Absolute dashboard path, e.g. /dashboard/glow-salon. This menu renders inside each
     * page's header, so relative links would resolve under the page (/overview/settings → 404). */
    base: string;
    newBookings: Booking[];
    failedMessages: number;
    timeZone: string;
    onCopyLink: () => Promise<boolean>;
    onLogout: () => void;
}) {
    const [open, setOpen] = useState<"bell" | "profile" | null>(null);
    const isStaff = Boolean(useAuth().user?.is_staff);
    const [copied, setCopied] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    // Choosing or paying for a plan is a notification too, until it is done.
    const plan = planNotice(useBilling().billing);
    const count = newBookings.length + failedMessages + (plan ? 1 : 0);

    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null);
        };
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
        document.addEventListener("mousedown", onDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    return (
        <div className="v-account" ref={ref}>
            <button
                type="button"
                className="v-round-button"
                aria-label={count ? `Notifications, ${count} new` : "Notifications"}
                aria-expanded={open === "bell"}
                onClick={() => setOpen(open === "bell" ? null : "bell")}
            >
                <Bell size={18} />
                {count > 0 && <span className="v-dot-badge">{count > 9 ? "9+" : count}</span>}
            </button>
            <button
                type="button"
                className="v-profile-button"
                aria-label="Your account"
                aria-expanded={open === "profile"}
                onClick={() => setOpen(open === "profile" ? null : "profile")}
            >
                {name.trim().charAt(0).toUpperCase() || "V"}
            </button>

            {open === "bell" && (
                <div className="v-popover v-popover-wide" role="dialog" aria-label="Notifications">
                    <strong className="v-popover-title">Notifications</strong>
                    {count === 0 && <p className="v-popover-empty">You’re all caught up.</p>}
                    {plan && (
                        <Link to={`${base}/plan`} className={`v-popover-item ${plan.urgent ? "is-warning" : ""}`} onClick={() => setOpen(null)}>
                            <span className="v-popover-icon"><CalendarClock size={15} /></span>
                            <span>
                                <b>{plan.title}</b>
                                <small>{plan.text}</small>
                            </span>
                        </Link>
                    )}
                    {newBookings.slice(0, 5).map((b) => (
                        <Link key={b.id} to={`${base}/bookings?sort=newest`} className="v-popover-item" onClick={() => setOpen(null)}>
                            <Avatar name={b.customer_name} size={30} />
                            <span>
                                <b>{b.customer_name}</b> booked {b.service_name}
                                <small>
                                    {formatDateTime(b.start, timeZone)} · {timeAgo(b.created_at)}
                                </small>
                            </span>
                        </Link>
                    ))}
                    {newBookings.length > 5 && (
                        <Link to={`${base}/bookings?sort=newest`} className="v-popover-more" onClick={() => setOpen(null)}>
                            {newBookings.length - 5} more new bookings →
                        </Link>
                    )}
                    {failedMessages > 0 && (
                        <Link to={`${base}/notifications`} className="v-popover-item is-warning" onClick={() => setOpen(null)}>
                            <span className="v-popover-icon"><Bell size={15} /></span>
                            <span>
                                <b>{failedMessages}</b> {failedMessages === 1 ? "message" : "messages"} could not be sent
                                <small>Check the address or try again</small>
                            </span>
                        </Link>
                    )}
                </div>
            )}

            {open === "profile" && (
                <div className="v-popover" role="menu" aria-label="Your account">
                    <div className="v-popover-user">
                        <strong>{name}</strong>
                        {email && <small>{email}</small>}
                    </div>
                    <a className="v-popover-link" href={`/book/${slug}`} target="_blank" rel="noreferrer" role="menuitem">
                        <ExternalLink size={15} /> Open booking page
                    </a>
                    <button
                        type="button"
                        className="v-popover-link"
                        role="menuitem"
                        onClick={async () => {
                            if (await onCopyLink()) {
                                setCopied(true);
                                setTimeout(() => setCopied(false), 1800);
                            }
                        }}
                    >
                        <Link2 size={15} /> {copied ? "Link copied" : "Copy booking link"}
                    </button>
                    <Link className="v-popover-link" to={`${base}/settings`} role="menuitem" onClick={() => setOpen(null)}>
                        <Settings size={15} /> Settings
                    </Link>
                    <Link className="v-popover-link" to="/businesses" role="menuitem" onClick={() => setOpen(null)}>
                        <Users size={15} /> Switch business
                    </Link>
                    <Link className="v-popover-link" to="/help" role="menuitem" onClick={() => setOpen(null)}>
                        <LifeBuoy size={15} /> Get help
                    </Link>
                    <Link className="v-popover-link" to={`${base}/support`} role="menuitem" onClick={() => setOpen(null)}>
                        <MessagesSquare size={15} /> Support tickets
                    </Link>
                    {isStaff && (
                        <Link className="v-popover-link" to="/admin" role="menuitem" onClick={() => setOpen(null)}>
                            <LayoutGrid size={15} /> Velora admin
                        </Link>
                    )}
                    <Link className="v-popover-link" to="/whats-new" role="menuitem" onClick={() => setOpen(null)}>
                        <Megaphone size={15} /> What’s new <small className="v-popover-version">{APP_VERSION}</small>
                    </Link>
                    <button type="button" className="v-popover-link" role="menuitem" onClick={onLogout}>
                        <LogOut size={15} /> Log out
                    </button>
                </div>
            )}
        </div>
    );
}

export default DashboardLayout;
