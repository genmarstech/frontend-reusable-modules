import { Smartphone } from "lucide-react";

/**
 * Kenyan design pieces (2026-12 "Effortlessly Kenyan" look): Maasai beadwork strips, the shuka
 * check, the flag badge and a Nairobi skyline. All drawn in CSS or SVG, no images. Styles in
 * src/styles/kenya.css.
 */

/** A strip of Maasai-style beadwork. Decorative. */
export function BeadStrip({ className = "" }: { className?: string }) {
    return <div className={`k-beads ${className}`} aria-hidden="true" />;
}

/** The Kenyan flag, drawn small for badges. */
export function KenyaFlag({ className = "k-flag" }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 30 20" aria-hidden="true" focusable="false">
            <rect width="30" height="20" rx="2.5" fill="#fff" />
            <rect width="30" height="5.6" fill="#111" />
            <rect y="7.2" width="30" height="5.6" fill="#bb0000" />
            <rect y="14.4" width="30" height="5.6" fill="#006600" />
            <path d="M15 2.6c2.6 2 3.8 4.6 3.8 7.4s-1.2 5.4-3.8 7.4c-2.6-2-3.8-4.6-3.8-7.4S12.4 4.6 15 2.6Z" fill="#bb0000" stroke="#fff" strokeWidth="1" />
            <path d="M15 4v12" stroke="#111" strokeWidth="1.1" />
            <path d="M8.5 3.5l13 13M21.5 3.5l-13 13" stroke="#fff" strokeWidth="0.9" opacity=".9" />
        </svg>
    );
}

/** "Built for Kenya" pill used in the hero and the footer. */
export function BuiltForKenya() {
    return (
        <span className="k-built">
            <KenyaFlag /> Built for Kenya
        </span>
    );
}

/** Nairobi skyline silhouette with the KICC tower. Decorative. */
export function NairobiSkyline({ className = "k-skyline" }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 520 120" preserveAspectRatio="xMaxYMax meet" aria-hidden="true" focusable="false">
            <path
                fill="currentColor"
                d="M0 120V98h16V84h12v14h10V74h14v46h8V86h12v34h8V66h6V48h4v18h6v54h10V78h16v42h12V88h10V58h8l2-12 2 12h8v62h10V80h14V64h4v56h12V92h16V70h10v50h14V86h18V38h4V20h3V6h2v14h3v18h4v82h12V74h10v46h14V90h16V62h12v58h10V82h14v38h10V96h20V72h14v48h12V88h16v32z"
            />
            {/* KICC: the round tower with its fluted top */}
            <path fill="currentColor" d="M300 120V52h-4l2-6h20l2 6h-4v68z" />
            <ellipse cx="308" cy="44" rx="14" ry="5" fill="currentColor" />
            <path d="M308 39v-12" stroke="currentColor" strokeWidth="2" />
        </svg>
    );
}

const SCHEDULE = [
    { time: "09:00", service: "Hair styling", client: "Achieng Wanjiru", status: "Confirmed" },
    { time: "10:30", service: "Facial treatment", client: "Mary Njeri", status: "Confirmed" },
    { time: "12:00", service: "Manicure & pedicure", client: "Caroline Akinyi", status: "Pending" },
];

/**
 * A small drawing of the Velora dashboard with made-up sample data, for the home page hero and the
 * log in and sign-up panels. Coded rather than a screenshot, so it always matches the current look.
 */
export function DashboardPreview({ className = "" }: { className?: string }) {
    return (
        <figure className={`k-dash ${className}`} aria-label="A preview of the Velora dashboard with sample bookings and an M-Pesa payments card">
            <div className="k-dash-side" aria-hidden="true">
                <span className="k-dash-logo">
                    velora<span>.</span>
                </span>
                {["Dashboard", "Bookings", "Clients", "Services", "Staff", "Analytics", "Settings"].map((item, i) => (
                    <span key={item} className={i === 0 ? "is-on" : ""}>
                        {item}
                    </span>
                ))}
            </div>
            <div className="k-dash-main" aria-hidden="true">
                <p className="k-dash-hello">Habari, Amina!</p>
                <p className="k-dash-sub">Here’s what’s happening at your business today.</p>
                <div className="k-dash-stats">
                    <span className="k-maroon"><b>12</b>Today’s bookings</span>
                    <span className="k-gold"><b>247</b>Clients</span>
                    <span className="k-green"><b>KES 48,500</b>This week</span>
                </div>
                <div className="k-dash-row">
                    <div className="k-dash-card">
                        <b>Upcoming appointments</b>
                        {SCHEDULE.map((s) => (
                            <div className="k-dash-appt" key={s.time}>
                                <span className="k-dash-time">{s.time}</span>
                                <span className="k-dash-who">
                                    <b>{s.service}</b>
                                    {s.client}
                                </span>
                                <span className={`k-dash-pill ${s.status === "Pending" ? "is-pending" : ""}`}>{s.status}</span>
                            </div>
                        ))}
                    </div>
                    <div className="k-dash-card">
                        <b>Bookings, last 30 days</b>
                        <svg viewBox="0 0 160 70" preserveAspectRatio="none" className="k-dash-chart">
                            <path d="M0 62 22 54 40 58 62 40 82 44 104 26 124 30 146 10 160 12V70H0Z" fill="#e3f2e8" />
                            <path d="M0 62 22 54 40 58 62 40 82 44 104 26 124 30 146 10 160 12" fill="none" stroke="#0e6b3e" strokeWidth="2.5" />
                        </svg>
                    </div>
                </div>
                <div className="k-dash-mpesa">
                    <Smartphone size={20} />
                    <span>
                        <b>Accept M-Pesa payments</b>
                        Clients pay their deposit by M-Pesa.
                    </span>
                    <em>✓ Enabled</em>
                </div>
            </div>
        </figure>
    );
}
