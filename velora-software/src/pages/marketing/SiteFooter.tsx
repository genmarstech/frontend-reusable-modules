import { Link } from "react-router";
import { Logo } from "../../components/Brand";
import { BeadStrip, KenyaFlag } from "../../components/Kenya";
import { NAV_PAGES } from "./content";
import { APP_VERSION } from "../../lib/version";

function SiteFooter() {
    return (
        <footer className="velora-footer">
            <BeadStrip className="k-footer-beads" />
            <Link to="/" className="velora-logo" aria-label="Velora home">
                <Logo />
            </Link>
            <p>Bookings and appointments, thoughtfully made for businesses in Kenya.</p>
            <p className="k-footer-built">
                <KenyaFlag /> Built for Kenya · Prices in KES · Pay by M-Pesa
            </p>
            <nav aria-label="Footer">
                {NAV_PAGES.map((page) => (
                    <Link key={page.to} to={page.to}>
                        {page.label}
                    </Link>
                ))}
                <Link to="/login">Log in</Link>
                <Link to="/register">Get started</Link>
            </nav>
            <small>
                © {new Date().getFullYear()} Velora Bookings. All rights reserved. · <Link to="/terms">Terms</Link> ·{" "}
                <Link to="/privacy">Privacy</Link> ·{" "}
                <Link to="/whats-new" title="What’s new in Velora">
                    Version {APP_VERSION}
                </Link>
            </small>
        </footer>
    );
}

export default SiteFooter;
