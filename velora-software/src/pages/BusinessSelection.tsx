import { Link, useNavigate } from "react-router";
import { useEffect, useMemo, useRef, useState, type SVGProps } from "react";
import { ArrowRight, CalendarDays, Check, ChevronDown, CreditCard, Info, LogOut, Palette, Plus, ScanFace, Scissors, Store } from "lucide-react";
import { CATEGORY_LABELS, type Business } from "../types/business";
import { getMyBusiness } from "../lib/api/auth";
import { mediaUrl } from "../lib/api/bookings";
import { discardOnboarding, getOnboarding, type OnboardingProgress } from "../lib/api/onboarding";
import { useAuth } from "../context/auth-context";
import { useBilling } from "../context/billing-context";
import { PlanReminder } from "../components/PlanReminder";
import { getLastBusiness } from "../lib/lastBusiness";
import { artThemeFor, type ArtTheme } from "../lib/artTheme";
import { Logo } from "../components/Brand";
import "./BusinessSelection.css";

/**
 * Cover photo for a business card, by business type. Pexels License photos,
 * credited in public/images/CREDITS.md. A business's own uploaded image is its
 * logo, which sits in the round badge under the photo instead.
 */
const COVERS: Record<ArtTheme, { src: string; position: string }> = {
    salon: { src: "/images/workspace/cover-salon.webp", position: "50% 55%" },
    beauty: { src: "/images/marketing/about-studio.webp", position: "50% 35%" },
    spa: { src: "/images/marketing/solutions-spas.webp", position: "50% 55%" },
    clinic: { src: "/images/marketing/solutions-clinics.webp", position: "50% 30%" },
    barber: { src: "/images/marketing/solutions-barbershops.webp", position: "50% 45%" },
    general: { src: "/images/marketing/features-reminders-insights.webp", position: "50% 30%" },
};

/** A lotus, drawn in currentColor, for spa cards and the divider. */
function Lotus(props: SVGProps<SVGSVGElement>) {
    return (
        <svg viewBox="0 0 32 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true" {...props}>
            <path d="M16 20c-3.2-2.6-4.4-6.6-3.2-11.6 1.4.8 2.5 1.8 3.2 3 .7-1.2 1.8-2.2 3.2-3 1.2 5-.0 9-3.2 11.6Z" />
            <path d="M14.2 19.4C10 19.2 6.6 16.6 5.4 11.8c2.6 0 5 1 7 3" />
            <path d="M17.8 19.4c4.2-.2 7.6-2.8 8.8-7.6-2.6 0-5 1-7 3" />
            <path d="M12.4 20.2C8 21 4 19.6 1.6 16.4c2-.8 4.2-.8 6.4.2M19.6 20.2c4.4.8 8.4-.6 10.8-3.8-2-.8-4.2-.8-6.4.2" />
        </svg>
    );
}

/** A straight razor, for barbershop cards (lucide has no razor). */
function Razor(props: SVGProps<SVGSVGElement>) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
            <path d="M9.2 3.6 18 12.4a2.2 2.2 0 0 1 0 3.1l-.6.6-10.9-6.4a2.4 2.4 0 0 1-.5-3.7l.4-.4a2.2 2.2 0 0 1 2.8-.0Z" />
            <path d="m11.2 11.4 2.8 2.8M14.8 14.6l3.6 6" />
            <circle cx="8.4" cy="6.4" r=".6" fill="currentColor" />
        </svg>
    );
}

function CategoryIcon({ theme }: { theme: ArtTheme }) {
    switch (theme) {
        case "spa": return <Lotus width={30} height={22} />;
        case "barber": return <Razor width={25} height={25} />;
        case "clinic": return <ScanFace size={24} strokeWidth={1.6} />;
        case "beauty": return <Palette size={24} strokeWidth={1.6} />;
        case "general": return <CalendarDays size={24} strokeWidth={1.6} />;
        default: return <Scissors size={24} strokeWidth={1.6} />;
    }
}

/** Broad tropical leaves for the page corners. Original artwork, brand greens. */
function Foliage({ className, flip = false }: { className: string; flip?: boolean }) {
    // [angle, stem length, leaf length, leaf width, tone] for each leaf fanning out from the pot corner.
    const leaves: [number, number, number, number, number][] = [
        [-84, 60, 200, 70, 1], [-62, 70, 230, 82, 0], [-40, 50, 220, 78, 2], [-18, 40, 190, 68, 0],
        [-100, 30, 160, 58, 3], [-72, 20, 170, 62, 2], [-50, 10, 150, 56, 3], [4, 20, 160, 58, 1],
    ];
    const tones = [["#4c6a52", "#6f8d72"], ["#5d7a60", "#8aa486"], ["#3e5948", "#5f7d63"], ["#6c8a6e", "#9bb397"]];
    const id = flip ? "bsx-leaf-r" : "bsx-leaf-l";
    return (
        <svg className={className} viewBox="0 0 400 400" aria-hidden="true" focusable="false" style={flip ? { transform: "scaleX(-1)" } : undefined}>
            <defs>
                {tones.map(([dark, light], i) => (
                    <linearGradient key={i} id={`${id}${i}`} x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0" stopColor={dark} />
                        <stop offset="1" stopColor={light} />
                    </linearGradient>
                ))}
            </defs>
            {leaves.map(([angle, stem, len, w, tone], i) => (
                <g key={i} transform={`translate(30 390) rotate(${angle})`}>
                    <path d={`M0 0L${stem} 0`} stroke={tones[tone][0]} strokeWidth="3" strokeLinecap="round" />
                    <g transform={`translate(${stem} 0) rotate(${i % 2 ? 8 : -8})`}>
                        <path
                            d={`M0 0C${len * 0.2} ${-w * 0.95} ${len * 0.68} ${-w * 0.9} ${len} ${-w * 0.12}C${len * 0.7} ${w * 0.5} ${len * 0.28} ${w * 0.62} 0 0Z`}
                            fill={`url(#${id}${tone})`}
                        />
                        <path
                            d={`M2 0Q${len * 0.55} ${-w * 0.22} ${len * 0.97} ${-w * 0.12}`}
                            stroke="#eef0e4"
                            strokeOpacity=".4"
                            strokeWidth="1.5"
                            fill="none"
                        />
                    </g>
                </g>
            ))}
        </svg>
    );
}

/** Initial-letter avatar with a small account menu: who is signed in, and Log out. */
function AccountMenu() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onDown = (e: PointerEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
        document.addEventListener("pointerdown", onDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("pointerdown", onDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    const name = user?.name || user?.email || "";
    return (
        <div className="bsx-account" ref={ref}>
            <button type="button" className="bsx-avatar-button" aria-label="Your account" aria-expanded={open} onClick={() => setOpen(!open)}>
                <span className="bsx-avatar">{name.trim().charAt(0).toUpperCase() || "V"}</span>
                <ChevronDown size={15} />
            </button>
            {open && (
                <div className="bsx-menu" role="menu" aria-label="Your account">
                    <div className="bsx-menu-user">
                        <strong>{user?.name}</strong>
                        {user?.email && <small>{user.email}</small>}
                    </div>
                    <Link to="/billing" role="menuitem">
                        <CreditCard size={15} /> Your plan
                    </Link>
                    <button
                        type="button"
                        role="menuitem"
                        onClick={async () => {
                            await logout();
                            navigate("/login", { replace: true });
                        }}
                    >
                        <LogOut size={15} /> Log out
                    </button>
                </div>
            )}
        </div>
    );
}

function BusinessSelection() {
    const navigate = useNavigate();
    // At the plan's business limit, "create" leads to the plan page instead of a form
    // the server would refuse.
    const { billing } = useBilling();
    const atLimit = Boolean(billing?.paywall && billing.plan && billing.businesses >= billing.plan.max_businesses);
    const createTo = atLimit ? "/billing" : "/onboarding/business";

    const [businesses, setBusinesses] = useState<Business[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string>("");
    // Set-up the owner started and left (closed the tab, logged out) before finishing.
    const [unfinished, setUnfinished] = useState<OnboardingProgress | null>(null);

    useEffect(() => {
        const fetchBusinesses = async (): Promise<void> => {
            try {
                const [data, progress] = await Promise.all([
                    getMyBusiness(),
                    // Older API versions have no progress; carry on without it.
                    getOnboarding().catch(() => null),
                ]);
                const results: Business[] = Array.isArray(data) ? data : [];
                setBusinesses(results);

                // Automatically send users with no businesses to onboarding.
                if (results.length === 0) {
                    navigate("/onboarding/business", { replace: true });
                    return;
                }
                // Their only business is half set up: take them back to the step they were on.
                if (progress?.active && progress.business && results.length === 1) {
                    navigate("/onboarding/business", { replace: true });
                    return;
                }
                if (progress?.active) setUnfinished(progress);
            } catch (err: unknown) {
                console.error("Failed to fetch businesses:", err);
                setError("Unable to load your businesses.");
            } finally {
                setLoading(false);
            }
        };

        fetchBusinesses();
    }, [navigate]);

    // The default is the business opened last on this device, or else the first one listed.
    // It goes first, so the most likely choice is the first card.
    const { ordered, defaultId } = useMemo(() => {
        const last = getLastBusiness();
        const chosen = businesses.find((b) => b.slug && b.slug === last) || businesses[0];
        return {
            ordered: chosen ? [chosen, ...businesses.filter((b) => b !== chosen)] : businesses,
            defaultId: chosen?.id,
        };
    }, [businesses]);

    const body = loading ? (
        <div className="bsx-state" role="status">
            <span className="bsx-spinner" aria-hidden="true" />
            <p>Loading your businesses…</p>
        </div>
    ) : error ? (
        <div className="bsx-state" role="alert">
            <p>{error}</p>
            <button type="button" className="bsx-create" onClick={() => window.location.reload()}>
                Try again
            </button>
        </div>
    ) : (
        <>
            <header className="bsx-intro">
                <span className="bsx-eyebrow">
                    <Store size={15} strokeWidth={1.7} aria-hidden="true" />
                    Velora workspace
                </span>
                <h1>
                    Select a <em>business.</em>
                </h1>
                <p>Choose the business workspace you want to manage.</p>
                <Link to={createTo} className="bsx-create">
                    <Plus size={18} strokeWidth={2.2} aria-hidden="true" />
                    {atLimit ? "Upgrade to add a business" : "Create New Business"}
                </Link>
            </header>

            <PlanReminder payTo="/billing" />

            {unfinished && (
                <aside className="bsx-resume" role="status">
                    <p>
                        <strong>
                            You were setting up{" "}
                            {unfinished.business?.business_name || unfinished.draft.business?.business_name || "a new business"}.
                        </strong>{" "}
                        Pick up on step {unfinished.step} of 4, where you left off.
                    </p>
                    <div className="bsx-resume-actions">
                        <Link to="/onboarding/business" className="bsx-create">
                            Continue setting up <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                        {!unfinished.business && (
                            <button
                                type="button"
                                className="bsx-resume-discard"
                                onClick={() => {
                                    setUnfinished(null);
                                    discardOnboarding().catch(() => undefined);
                                }}
                            >
                                Discard
                            </button>
                        )}
                    </div>
                </aside>
            )}

            <ul className={`bsx-grid${ordered.length === 1 ? " is-single" : ""}`}>
                {ordered.map((business) => {
                    const theme = artThemeFor(business.business_category);
                    const cover = COVERS[theme];
                    const label =
                        business.business_type_label ||
                        CATEGORY_LABELS[business.business_category] ||
                        business.business_category_label ||
                        business.business_category;
                    const isDefault = business.id === defaultId;
                    const count = business.service_count;
                    return (
                        <li key={business.id} className={`bsx-card${isDefault ? " is-default" : ""}`}>
                            <div className="bsx-cover">
                                <img src={cover.src} alt="" loading="lazy" style={{ objectPosition: cover.position }} />
                                {isDefault && (
                                    <span className="bsx-default">
                                        <Check size={12} strokeWidth={3} aria-hidden="true" />
                                        Default
                                    </span>
                                )}
                            </div>
                            <span className={`bsx-icon${business.business_logo ? " has-logo" : ""}`}>
                                {business.business_logo ? (
                                    <img src={mediaUrl(business.business_logo) ?? undefined} alt="" />
                                ) : (
                                    <CategoryIcon theme={theme} />
                                )}
                            </span>
                            <h2>{business.business_name}</h2>
                            <p className="bsx-meta">
                                {label}
                                {typeof count === "number" && (
                                    <>
                                        <span aria-hidden="true">•</span>
                                        {count === 1 ? "1 service" : `${count} services`}
                                    </>
                                )}
                            </p>
                            <Link
                                to={`/dashboard/${encodeURIComponent(business.slug || String(business.id))}/overview`}
                                className="bsx-open"
                                aria-label={`Open ${business.business_name} dashboard`}
                            >
                                Open dashboard <ArrowRight size={16} aria-hidden="true" />
                            </Link>
                        </li>
                    );
                })}
            </ul>

            <div className="bsx-divider" aria-hidden="true">
                <span />
                <Lotus width={34} height={24} />
                <span />
            </div>

            <aside className="bsx-hint">
                <Info size={18} aria-hidden="true" />
                <p>
                    {atLimit && billing?.plan
                        ? `Your ${billing.plan.name} plan holds ${billing.plan.max_businesses} businesses. Upgrade to add another.`
                        : "Need to add another business? You can create a new workspace anytime."}
                </p>
                <Link to={createTo}>
                    {atLimit ? "See plans" : "Create Business"} <ArrowRight size={15} aria-hidden="true" />
                </Link>
            </aside>
        </>
    );

    return (
        <div className="bsx">
            <div className="bsx-backdrop" aria-hidden="true">
                <img src="/images/workspace/backdrop-spa-room.webp" alt="" />
            </div>
            <span className="bsx-blob" aria-hidden="true" />
            <span className="bsx-wave" aria-hidden="true" />
            <Foliage className="bsx-plant bsx-plant-left" />
            <Foliage className="bsx-plant bsx-plant-bottom-left" />
            <Foliage className="bsx-plant bsx-plant-bottom-right" flip />

            <nav className="bsx-top" aria-label="Velora">
                <Link to="/" className="bsx-logo" aria-label="Velora home">
                    <Logo />
                </Link>
                <div className="bsx-links">
                    <Link to="/features">Features</Link>
                    <Link to="/about">About Us</Link>
                    <Link to="/how-it-works">How it works</Link>
                </div>
                <AccountMenu />
            </nav>

            <main className="bsx-main">{body}</main>
        </div>
    );
}

export default BusinessSelection;
