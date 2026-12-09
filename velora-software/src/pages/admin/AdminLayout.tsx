import { Suspense, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import {
    Activity,
    AlertTriangle,
    Bug,
    Building2,
    CreditCard,
    KeyRound,
    LayoutGrid,
    LifeBuoy,
    LogOut,
    Menu,
    Palette,
    MessageSquareWarning,
    Send,
    Users,
} from "lucide-react";
import { useAuth } from "../../context/auth-context";
import { Logo } from "../../components/Brand";
import { LostArt } from "../../components/Illustrations";
import StatusPage from "../../components/StatusPage";
import { PageLoading, Spinner } from "../../components/ui";
import { adminFlags, adminTickets, adminErrors } from "../../lib/api/ops";
import { usePageMeta } from "../../lib/usePageMeta";
import { API_URL } from "../../lib/api/axios";
import "../../styles/dashboard.css";
import "../../styles/dashboard-refresh.css";

const NAV = [
    { to: "overview", label: "Overview", icon: LayoutGrid },
    { to: "flags", label: "Red flags", icon: AlertTriangle, badge: "flags" },
    { to: "tickets", label: "Support tickets", icon: LifeBuoy, badge: "tickets" },
    { section: "Watch" },
    { to: "errors", label: "Errors", icon: Bug, badge: "errors" },
    { to: "activity", label: "Activity log", icon: Activity },
    { to: "messages", label: "Messages", icon: Send },
    { to: "payments", label: "Payments", icon: CreditCard },
    { section: "Manage" },
    { to: "businesses", label: "Businesses", icon: Building2 },
    { to: "users", label: "Owners & team", icon: Users },
    { to: "early-access", label: "Early access links", icon: KeyRound },
    { section: "Marketing" },
    { to: "brand", label: "Brand assets", icon: Palette },
] as const;

type Badges = { flags: number; tickets: number; errors: number };

function AdminLayout() {
    const { user, loading, logout } = useAuth();
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const [navOpen, setNavOpen] = useState(false);
    const [badges, setBadges] = useState<Badges>({ flags: 0, tickets: 0, errors: 0 });
    const staff = Boolean(user?.is_staff);

    const section = pathname.split("/")[2] || "overview";
    const current = NAV.find((n) => "to" in n && n.to === section);
    usePageMeta(`${current && "label" in current ? current.label : "Admin"} · Velora admin`);

    // Sidebar counts: critical red flags, tickets waiting for us, open errors. Every minute.
    useEffect(() => {
        if (!staff) return;
        let active = true;
        const check = () => {
            Promise.all([
                adminFlags().catch(() => ({ flags: [] })),
                adminTickets({ status: "open", limit: 1 }).catch(() => null),
                adminErrors({ status: "open", level: "error", limit: 1 }).catch(() => null),
            ]).then(([f, t, e]) => {
                if (!active) return;
                setBadges({
                    flags: f.flags.filter((x) => x.severity === "critical").length,
                    tickets: t?.count || 0,
                    errors: e?.count || 0,
                });
            });
        };
        check();
        const timer = window.setInterval(check, 60_000);
        return () => {
            active = false;
            window.clearInterval(timer);
        };
    }, [staff, pathname]);

    if (loading) return <PageLoading label="Checking your session..." />;
    if (!staff) {
        return (
            <StatusPage
                art={<LostArt />}
                title="This page is for the Velora team"
                text="The admin console is only open to Velora staff accounts. If you need help with your business, open a support ticket."
            >
                <Link to="/support" className="v-btn">Get support</Link>
                <Link to="/businesses" className="v-btn v-btn-ghost">Your businesses</Link>
            </StatusPage>
        );
    }

    const handleLogout = async () => {
        await logout();
        navigate("/login", { replace: true });
    };

    return (
        <div className={`v-shell adm-shell ${navOpen ? "nav-open" : ""}`}>
            {navOpen && <button type="button" className="v-nav-backdrop" aria-label="Close menu" onClick={() => setNavOpen(false)} />}
            <aside className="v-sidebar" id="adm-sidebar" aria-label="Admin navigation">
                <Link to="/admin" className="v-sidebar-logo" aria-label="Velora admin home">
                    <Logo />
                </Link>
                <div className="adm-console-tag">
                    <span className="adm-eyebrow">Velora team</span>
                    <strong>Admin console</strong>
                    <small>{user?.email}</small>
                </div>
                <nav className="v-nav" onClick={() => setNavOpen(false)}>
                    {NAV.map((item) =>
                        "section" in item ? (
                            <div className="v-nav-label" key={item.section}>{item.section}</div>
                        ) : (
                            <NavLink key={item.to} to={item.to}>
                                <item.icon />
                                {item.label}
                                {"badge" in item && badges[item.badge] > 0 && (
                                    <span className={`v-nav-badge ${item.badge === "flags" ? "adm-badge-red" : ""}`}>
                                        {badges[item.badge] > 99 ? "99+" : badges[item.badge]}
                                    </span>
                                )}
                            </NavLink>
                        )
                    )}
                </nav>
                <div className="v-sidebar-footer">
                    <a className="adm-side-link" href={`${API_URL}admin/`} target="_blank" rel="noreferrer">
                        <MessageSquareWarning size={15} aria-hidden="true" /> Database admin
                    </a>
                    <Link className="adm-side-link" to="/businesses">
                        <Building2 size={15} aria-hidden="true" /> My own workspace
                    </Link>
                    <button type="button" className="v-logout" onClick={handleLogout}>
                        <LogOut size={17} aria-hidden="true" /> Log out
                    </button>
                </div>
            </aside>
            <div className="v-main">
                <div className="v-mobile-bar">
                    <Link to="/admin" className="v-sidebar-logo" aria-label="Velora admin home">
                        <Logo />
                    </Link>
                    <div className="v-mobile-bar-actions">
                        <button
                            type="button"
                            className="v-icon-button"
                            onClick={() => setNavOpen(!navOpen)}
                            aria-label={navOpen ? "Close menu" : "Open menu"}
                            aria-expanded={navOpen}
                            aria-controls="adm-sidebar"
                        >
                            <Menu size={18} />
                        </button>
                    </div>
                </div>
                <main className="v-content adm-content">
                    <Suspense fallback={<Spinner label="Loading..." />}>
                        <div className="page-transition" key={pathname}>
                            <Outlet />
                        </div>
                    </Suspense>
                </main>
            </div>
        </div>
    );
}

export default AdminLayout;
