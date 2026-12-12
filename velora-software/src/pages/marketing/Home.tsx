import { Link } from "react-router";
import { ArrowRight, Banknote, CalendarDays, Play, Smartphone, TrendingUp, Users, Zap } from "lucide-react";
import { BookingArt, ClientsArt, PhoneBookingArt, SuccessArt } from "../../components/Illustrations";
import { usePublicPageMeta } from "../../lib/usePageMeta";
import { BrushStroke } from "./art";
import { BeadStrip, BuiltForKenya, DashboardPreview, NairobiSkyline } from "../../components/Kenya";
import { FinalCta } from "./parts";

/** The four things Velora does, as a strip under the hero. */
const KENYA_FEATURES = [
    { icon: CalendarDays, title: "Smart booking", text: "Clients book online, any time, or you add walk-ins." },
    { icon: Users, title: "Manage your team", text: "Give each stylist their own schedule." },
    { icon: TrendingUp, title: "Grow your business", text: "See your busiest days and top services." },
    { icon: Smartphone, title: "Accept M-Pesa", text: "Deposits and payments, the way clients already pay." },
];

const EXPLORE = [
  { to: "/features", art: BookingArt, title: "Features", text: "Online booking, client records, team schedules and reminders." },
  { to: "/solutions", art: ClientsArt, title: "Solutions", text: "How Velora fits salons, barbershops, spas, clinics and freelancers." },
  { to: "/how-it-works", art: PhoneBookingArt, title: "How it works", text: "Three steps from sign-up to your first online booking." },
  { to: "/about", art: SuccessArt, title: "About", text: "Why we built Velora, and what we promise the businesses that use it." },
];

function Home() {
  usePublicPageMeta("/");

  return (
    <>
      {/* HERO: "Effortlessly Kenyan" (2026-12). Pieces in components/Kenya.tsx, styles in styles/kenya.css. */}
      <section className="khero">
        <div className="khero-corner k-shuka" aria-hidden="true" />
        <div className="khero-inner">
          <div className="khero-content">
            <div className="khero-tags">
              <BuiltForKenya />
              <span>For salons, barbershops, spas &amp; clinics</span>
            </div>

            <h1>
              Beautifully
              <br />
              managed.
              <br />
              <em>
                Effortlessly Kenyan.
                <BrushStroke />
              </em>
            </h1>

            <p className="khero-text">
              Run your beauty business with less effort. Manage appointments, services, staff and
              clients, while your customers book you online, anytime, anywhere, and pay by M-Pesa.
            </p>

            <div className="hero2-actions">
              <Link to="/register" className="hero2-primary">
                Get started for free <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link to="/how-it-works" className="hero2-secondary">
                <span className="hero2-play" aria-hidden="true">
                  <Play size={15} />
                </span>
                See how it works
              </Link>
            </div>

            <ul className="hero2-trust">
              <li>
                <Smartphone aria-hidden="true" /> Pay by M-Pesa
              </li>
              <li>
                <Banknote aria-hidden="true" /> Prices in KES
              </li>
              <li>
                <Zap aria-hidden="true" /> Set up in minutes
              </li>
            </ul>
          </div>

          <div className="khero-visual">
            <figure className="khero-photo">
              <img src="/images/marketing/hero-owner.webp" alt="" width={675} height={900} fetchPriority="high" />
            </figure>
            <svg className="khero-bangle" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
              <circle cx="60" cy="60" r="50" fill="none" stroke="#b5121b" strokeWidth="10" strokeDasharray="8 4" />
              <circle cx="60" cy="60" r="38" fill="none" stroke="#1f4fb4" strokeWidth="9" strokeDasharray="7 4" />
              <circle cx="60" cy="60" r="27" fill="none" stroke="#e0a030" strokeWidth="8" strokeDasharray="6 4" />
              <circle cx="60" cy="60" r="17" fill="none" stroke="#0e7a3e" strokeWidth="7" strokeDasharray="5 3" />
            </svg>
            <DashboardPreview />
            <NairobiSkyline className="k-skyline khero-skyline" />
          </div>
        </div>
        <svg className="khero-wave" viewBox="0 0 1440 40" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d="M0 20C240 0 480 40 720 24S1200 6 1440 22V40H0Z" fill="#fff" />
        </svg>
      </section>

      {/* WHAT VELORA DOES */}
      <section className="kstrip" aria-label="What Velora does">
        <div className="kstrip-inner">
          {KENYA_FEATURES.map(({ icon: Icon, title, text }) => (
            <div className="kstrip-item" key={title}>
              <Icon aria-hidden="true" />
              <span>
                <b>{title}</b>
                {text}
              </span>
            </div>
          ))}
          <p className="kstrip-script">Beauty. Business. Kenya.</p>
        </div>
      </section>
      <BeadStrip />

      {/* EXPLORE: each part of the site has its own page */}
      <section className="features-section explore-section">
        <div className="section-heading">
          <span className="section-eyebrow">THE VELORA EXPERIENCE</span>
          <h2>
            Everything your business needs.
            <br />
            <span>All in one place.</span>
          </h2>
          <p>Less time chasing bookings. More time with the people in your chair.</p>
        </div>

        <div className="features-grid">
          {EXPLORE.map(({ to, art: Art, title, text }) => (
            <Link to={to} className="feature-card explore-card" key={to}>
              <Art className="explore-art" />
              <h3>{title}</h3>
              <p>{text}</p>
              <span className="explore-more">
                Explore {title.toLowerCase()} <ArrowRight size={16} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <FinalCta />
    </>
  );
}

export default Home;
