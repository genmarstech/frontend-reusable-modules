import type { ReactNode } from "react";
import { Link } from "react-router";
import { ArrowRight, CalendarCheck, ShieldCheck, Zap } from "lucide-react";

import { LogoMark } from "./Brand";
import { LeafSpray } from "./Decor";
import { artThemeFor } from "../lib/artTheme";
import { contactLinks, heroPhotoFor, type ShellBusiness } from "../lib/bookingLook";

/**
 * The customer-facing frame shared by the booking page, "Manage booking" and
 * "My bookings": the business's top bar, the calm photo hero and the cream page
 * the white card sits on. Styles live in styles/booking-spa.css (.bkx).
 */
export function BookingShell({
    business,
    chip,
    title,
    intro,
    note,
    links,
    account,
    cta,
    children,
}: {
    business: ShellBusiness;
    /** Small pill above the headline, e.g. "Book your appointment". */
    chip: ReactNode;
    title?: ReactNode;
    intro?: ReactNode;
    /** A line under the intro, e.g. "Welcome back, Amina". */
    note?: ReactNode;
    /** Extra links in the middle of the top bar; "Contact" is added when there is a way to reach the business. */
    links?: ReactNode;
    /** Pills on the right of the top bar (sign in, my bookings...). */
    account?: ReactNode;
    /** The green button at the far right of the top bar. */
    cta?: { label: string; to?: string; onClick?: () => void };
    children: ReactNode;
}) {
    const hero = heroPhotoFor(artThemeFor(business.category));
    const { contact } = contactLinks(business);
    const ctaInner = cta && <>{cta.label} <ArrowRight size={16} /></>;

    return (
        <main className="bk-page bkx">
            <LeafSpray className="bkx-leaf bkx-leaf-top" />
            <LeafSpray className="bkx-leaf bkx-leaf-bottom" />

            <header className="bkx-nav">
                <Link to={`/book/${business.slug}`} className="bkx-brand">
                    <span className="bkx-brand-tile">{business.logo ? <img src={business.logo} alt="" /> : business.name.charAt(0)}</span>
                    <span className="bkx-brand-name">{business.name}</span>
                </Link>
                <nav className="bkx-links" aria-label={`${business.name} links`}>
                    {links}
                    {contact && <a href={contact} target="_blank" rel="noreferrer">Contact</a>}
                </nav>
                <div className="bkx-account">
                    {account}
                    {cta &&
                        (cta.to ? (
                            <Link to={cta.to} className="bkx-cta">{ctaInner}</Link>
                        ) : (
                            <button type="button" className="bkx-cta" onClick={cta.onClick}>{ctaInner}</button>
                        ))}
                </div>
            </header>

            <section className="bkx-hero">
                <div className="bkx-hero-photo" aria-hidden="true">
                    <picture>
                        <source media="(max-width: 760px)" srcSet={hero.phone} />
                        <img src={hero.src} alt="" style={{ objectPosition: hero.position }} />
                    </picture>
                </div>
                <div className="bkx-hero-text">
                    <span className="bkx-chip">{chip}</span>
                    <h1>{title ?? business.name}</h1>
                    {intro && <p>{intro}</p>}
                    {note && <span className="bkx-hello">{note}</span>}
                </div>
            </section>

            <div className="bkx-wrap">{children}</div>
        </main>
    );
}

/** Three honest promises under the card. */
export function BookingTrust({ businessName, changeHours }: { businessName: string; changeHours?: number }) {
    return (
        <ul className="bkx-trust">
            <li><ShieldCheck size={26} strokeWidth={1.5} /><div><strong>Private &amp; secure</strong><small>Your details go only to {businessName}</small></div></li>
            <li><Zap size={26} strokeWidth={1.5} /><div><strong>Book in a minute</strong><small>No calls, no waiting</small></div></li>
            <li>
                <CalendarCheck size={26} strokeWidth={1.5} />
                <div>
                    <strong>Easy to change</strong>
                    <small>Reschedule or cancel online{changeHours ? `, up to ${changeHours}h before` : ""}</small>
                </div>
            </li>
        </ul>
    );
}

export function BookingFooter({ business, children }: { business: ShellBusiness; children?: ReactNode }) {
    const { whatsapp } = contactLinks(business);
    return (
        <div className="bk-footer">
            {children}
            {whatsapp && <>Questions? <a href={whatsapp} target="_blank" rel="noreferrer">WhatsApp {business.name}</a><br /></>}
            <Link to="/" className="bk-powered">Powered by <LogoMark /> <span>velora.</span></Link>
        </div>
    );
}
