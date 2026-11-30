import { useEffect } from "react";
import { Link } from "react-router";
import { ArrowRight, Banknote, CalendarCheck, Clock3, Info, Smartphone, Zap } from "lucide-react";
import { CATEGORY_SLUGS, type CategorySlug } from "../../lib/categoryLinks";
import { FALLBACK_PLANS, formatKes } from "../../lib/plans";
import { SITE } from "../../lib/site";
import { rememberSignupCategory } from "../../lib/signupCategory";
import { usePageMeta } from "../../lib/usePageMeta";
import { CATEGORY_PAGES } from "./categories";
import { STEPS } from "./content";
import { FinalCta } from "./parts";

const SITE_HOST = SITE.url.replace(/^https?:\/\//, "");
const LOWEST_PRICE = Math.min(...FALLBACK_PLANS.map((plan) => plan.price));

function duration(minutes: number) {
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest ? `${hours} hr ${rest} min` : `${hours} hr`;
}

/**
 * A landing page for one kind of business, at a short link like /salon or /tattoo.
 * Its buttons carry the category into sign-up, so onboarding opens with it picked.
 */
function CategoryLanding({ slug }: { slug: CategorySlug }) {
    const page = CATEGORY_PAGES[slug];
    const signUp = `/register?for=${slug}`;
    usePageMeta(page.title, `${page.intro} Sign up at ${SITE_HOST}/${slug}.`);

    // Remember the category even if they sign up later from another page.
    useEffect(() => rememberSignupCategory(slug), [slug]);

    return (
        <div className="cat-page">
            <aside className="cat-notice" role="note">
                <Info aria-hidden="true" />
                <p>
                    <strong>This page is for businesses.</strong> Looking to book an appointment? Ask{" "}
                    {`your ${page.plural.replace(/s$/, "")} for ${page.solo ? "their" : "its"}`}{" "}
                    booking link. It looks like <code>{SITE_HOST}/book/their-name</code>.
                </p>
            </aside>

            <section className="page-intro has-art cat-hero">
                <div className="page-intro-text">
                    <span className="section-eyebrow">{page.eyebrow}</span>
                    <h1>
                        {page.heading}
                        <br />
                        <span>{page.accent}</span>
                    </h1>
                    <p>{page.intro}</p>
                    <div className="cat-actions">
                        <Link to={signUp} className="hero2-primary">
                            Get started <ArrowRight size={18} aria-hidden="true" />
                        </Link>
                        <Link to="/pricing" className="hero2-secondary">
                            See pricing
                        </Link>
                    </div>
                    <ul className="hero2-trust cat-trust">
                        <li>
                            <Zap aria-hidden="true" /> Set up in minutes
                        </li>
                        <li>
                            <Smartphone aria-hidden="true" /> Pay with M-Pesa
                        </li>
                        <li>
                            <Banknote aria-hidden="true" /> From {formatKes(LOWEST_PRICE)} a month
                        </li>
                    </ul>
                </div>
                <img className="page-intro-photo" src={page.photo} alt="" width={1200} height={900} fetchPriority="high" />
            </section>

            <section className="cat-why">
                <div className="section-heading">
                    <span className="section-eyebrow">Made for {page.plural}</span>
                    <h2>
                        Less time on your phone.
                        <br />
                        <span>More time with your {page.clientWord}.</span>
                    </h2>
                </div>
                <div className="cat-points">
                    {page.points.map((point) => (
                        <article className="feature-card cat-point" key={point.title}>
                            <h3>{point.title}</h3>
                            <p>{point.text}</p>
                        </article>
                    ))}
                </div>
            </section>

            <section className="cat-preview" aria-label="What your booking page could look like">
                <div className="cat-preview-text">
                    <span className="section-eyebrow">Your booking page</span>
                    <h2>
                        One link.
                        <br />
                        <span>Your whole menu.</span>
                    </h2>
                    <p>
                        Add your services, prices in KES and how long each takes. Velora turns them into a booking page
                        your {page.clientWord} can use any time of day.
                    </p>
                </div>
                <div className="cat-mock" aria-hidden="true">
                    <div className="cat-mock-bar">
                        <span />
                        <span />
                        <span />
                        <code>
                            {SITE_HOST}/book/{page.sample.slug}
                        </code>
                    </div>
                    <div className="cat-mock-body">
                        <p className="cat-mock-name">{page.sample.name}</p>
                        <p className="cat-mock-sub">Choose a service</p>
                        <ul>
                            {page.sample.services.map((service, index) => (
                                <li key={service.name} className={index === 0 ? "is-picked" : ""}>
                                    <span className="cat-mock-service">{service.name}</span>
                                    <span className="cat-mock-meta">
                                        <Clock3 size={13} /> {duration(service.minutes)}
                                    </span>
                                    <span className="cat-mock-price">
                                        {service.price ? formatKes(service.price) : "Free"}
                                    </span>
                                </li>
                            ))}
                        </ul>
                        <span className="cat-mock-button">
                            <CalendarCheck size={15} /> Pick a time
                        </span>
                    </div>
                    <p className="cat-mock-note">Sample page. Your own name, services and prices go here.</p>
                </div>
            </section>

            <section className="how-section cat-steps">
                <div className="section-heading">
                    <span className="section-eyebrow">Getting started</span>
                    <h2>
                        Three steps.
                        <br />
                        <span>Then the bookings come to you.</span>
                    </h2>
                </div>
                <ol className="steps-grid">
                    {STEPS.map(({ art: Art, title, text }, index) => (
                        <li className="step-card" key={title}>
                            <Art className="step-art" />
                            <span>0{index + 1}</span>
                            <h3>{title}</h3>
                            <p>{text}</p>
                        </li>
                    ))}
                </ol>
            </section>

            <nav className="cat-others" aria-label="Velora for other businesses">
                <p>Not quite you? Velora also works for</p>
                <ul>
                    {CATEGORY_SLUGS.filter((other) => other !== slug).map((other) => (
                        <li key={other}>
                            <Link to={`/${other}`}>{CATEGORY_PAGES[other].label}</Link>
                        </li>
                    ))}
                </ul>
            </nav>

            <FinalCta to={signUp} eyebrow={`Velora for ${page.plural}`}>
                Set up your services, hours and booking link today, and let Velora keep the diary while you look after
                your {page.clientWord}.
            </FinalCta>
        </div>
    );
}

export default CategoryLanding;
