import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, ChevronDown, MessageCircle, Phone, PlayCircle, Ticket } from "lucide-react";
import { PAGE_SEO } from "../../lib/seo";
import { SITE } from "../../lib/site";
import {
    formatClock,
    isoDuration,
    SUPPORT,
    supportTelHref,
    supportWhatsAppHref,
    TUTORIALS,
    type Tutorial,
} from "../../lib/support";
import { usePageMeta } from "../../lib/usePageMeta";
import { FinalCta } from "./parts";

/** Short how-tos for the questions owners ask most. Only what the product does today. */
const GUIDES: { title: string; steps: string[] }[] = [
    {
        title: "Create your account and choose a plan",
        steps: [
            "Go to Get started and sign up with your name, email and a password, or with Google.",
            "Choose a plan and pay with M-Pesa. You’ll get the payment request on your phone.",
            "Add your business: its name, what kind of business it is, and your logo if you have one.",
        ],
    },
    {
        title: "Add your services, opening hours and team",
        steps: [
            "In your dashboard, open Services and add each service with its price in KES and how long it takes.",
            "Open Schedule and set your opening hours. Clients can only book once your hours are set.",
            "Open Team to add your stylists, barbers or therapists, so clients can choose who they see.",
        ],
    },
    {
        title: "Share your booking link",
        steps: [
            "Your link looks like getvelora.co.ke/book/your-business. Copy it from the menu at the top right of your dashboard.",
            "Put it in your Instagram bio, your WhatsApp status or your Google profile, and send it to your regulars.",
            "Clients pick a service, a time that is really free, and they’re booked. New bookings show in Bookings.",
        ],
    },
    {
        title: "Turn on WhatsApp and Telegram",
        steps: [
            "Open Channels in your dashboard.",
            "Switch on WhatsApp or Telegram, so clients can book, rebook and get reminders there.",
            "Share the chat link or QR code from the same page.",
        ],
    },
    {
        title: "Record deposits and payments",
        steps: [
            "Open a booking and choose Record payment: a deposit, a balance or a refund, paid by M-Pesa, cash or card.",
            "Payments shows everything you’ve recorded and what is still owed.",
            "Velora keeps the record. Clients still pay you directly, the way they do today.",
        ],
    },
    {
        title: "Reschedule or cancel a booking",
        steps: [
            "In Bookings, open the booking and change its time or cancel it.",
            "Clients can also reschedule or cancel from the link in their confirmation, within your policy.",
        ],
    },
    {
        title: "Forgot your password",
        steps: [
            "On the Log in page, choose Forgot password and enter your email.",
            "Open the email from Velora and set a new password. The link works once.",
        ],
    },
];

/** The phone version of a video on narrow portrait screens, the wide one everywhere else. */
function usePortraitPhone() {
    const query = "(max-width: 640px) and (orientation: portrait)";
    const [match, setMatch] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
    useEffect(() => {
        const mq = window.matchMedia(query);
        const onChange = () => setMatch(mq.matches);
        mq.addEventListener("change", onChange);
        return () => mq.removeEventListener("change", onChange);
    }, []);
    return match;
}

function TutorialPlayer({ tutorial }: { tutorial: Tutorial }) {
    const portrait = usePortraitPhone();
    const version = portrait && tutorial.tall ? tutorial.tall : tutorial.wide;
    const videoRef = useRef<HTMLVideoElement>(null);
    const [time, setTime] = useState(0);

    const jump = (at: number) => {
        const video = videoRef.current;
        if (!video) return;
        const go = () => {
            video.currentTime = at;
            void video.play().catch(() => {});
        };
        if (video.readyState >= 1) return go();
        // Not loaded yet (preload="none"): fetch the start of the file, then jump.
        video.addEventListener("loadedmetadata", go, { once: true });
        video.preload = "metadata";
        video.load();
    };

    const current = tutorial.chapters.reduce((found, c, i) => (time >= c.at ? i : found), 0);

    return (
        <article className={`help-tutorial ${version === tutorial.tall ? "is-tall" : ""}`}>
            <div className="help-video-frame">
                {/* preload="none": nothing downloads until someone presses play. */}
                <video
                    key={version.src}
                    ref={videoRef}
                    src={version.src}
                    poster={version.poster}
                    controls
                    playsInline
                    preload="none"
                    onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
                    aria-label={tutorial.title}
                >
                    Your browser can’t play this video. <a href={version.src}>Download it</a> instead.
                </video>
            </div>
            <div className="help-tutorial-text">
                <span className="help-duration">
                    <PlayCircle size={15} aria-hidden="true" /> {formatClock(tutorial.duration)}
                </span>
                <h3>{tutorial.title}</h3>
                <p>{tutorial.summary}</p>
                <ol className="help-chapters" aria-label="Jump to a part of the video">
                    {tutorial.chapters.map((c, i) => (
                        <li key={c.at}>
                            <button
                                type="button"
                                className={time > 0 && i === current ? "is-current" : ""}
                                onClick={() => jump(c.at)}
                            >
                                <time>{formatClock(c.at)}</time>
                                <span>{c.label}</span>
                            </button>
                        </li>
                    ))}
                </ol>
            </div>
        </article>
    );
}

/** Get help: call or WhatsApp the Velora team, tutorial videos and short how-tos. */
function Help() {
    const seo = PAGE_SEO["/help"];
    const videosLd = {
        "@context": "https://schema.org",
        "@graph": TUTORIALS.map((t) => ({
            "@type": "VideoObject",
            name: `${t.title} · Velora Bookings`,
            description: t.summary,
            thumbnailUrl: `${SITE.url}${t.wide.poster}`,
            contentUrl: `${SITE.url}${t.wide.src}`,
            uploadDate: t.published,
            duration: isoDuration(t.duration),
            inLanguage: "en-KE",
            publisher: { "@id": `${SITE.url}/#organization` },
            hasPart: t.chapters.map((c, i) => ({
                "@type": "Clip",
                name: c.label,
                startOffset: c.at,
                endOffset: t.chapters[i + 1]?.at ?? t.duration,
                url: `${SITE.url}/help#t=${c.at}`,
            })),
        })),
    };
    usePageMeta(seo.title, seo.description, videosLd);

    return (
        <>
            <section className="page-intro help-intro">
                <div className="page-intro-text">
                    <span className="section-eyebrow">GET HELP</span>
                    <h1>
                        Stuck on something?
                        <br />
                        <span>Talk to a real person.</span>
                    </h1>
                    <p>
                        Call or WhatsApp the Velora team and we’ll help you set up, share your link or sort out a booking.
                        Or watch the tutorial and follow the short guides below.
                    </p>
                </div>

                <div className="help-contact" aria-label="Contact the Velora team">
                    <a className="help-contact-card" href={supportTelHref}>
                        <span className="help-contact-icon" aria-hidden="true">
                            <Phone />
                        </span>
                        <span>
                            <small>Call us</small>
                            <strong>{SUPPORT.phoneDisplay}</strong>
                        </span>
                        <ArrowRight size={18} aria-hidden="true" />
                    </a>
                    <a className="help-contact-card" href={supportWhatsAppHref()} target="_blank" rel="noreferrer">
                        <span className="help-contact-icon is-whatsapp" aria-hidden="true">
                            <MessageCircle />
                        </span>
                        <span>
                            <small>WhatsApp us</small>
                            <strong>{SUPPORT.phoneDisplay}</strong>
                        </span>
                        <ArrowRight size={18} aria-hidden="true" />
                    </a>
                    <Link className="help-contact-card" to="/support">
                        <span className="help-contact-icon" aria-hidden="true">
                            <Ticket />
                        </span>
                        <span>
                            <small>Already on Velora?</small>
                            <strong>Open a support ticket</strong>
                        </span>
                        <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                    {SITE.contactEmail && (
                        <a className="help-contact-link" href={`mailto:${SITE.contactEmail}`}>
                            Or email {SITE.contactEmail}
                        </a>
                    )}
                </div>
            </section>

            <section className="features-section help-section" id="tutorials">
                <div className="section-heading">
                    <span className="section-eyebrow">VIDEO TUTORIALS</span>
                    <h2>
                        See it before
                        <br />
                        <span>you set it up.</span>
                    </h2>
                </div>
                {TUTORIALS.map((t) => (
                    <TutorialPlayer key={t.id} tutorial={t} />
                ))}
            </section>

            <section className="features-section help-section" id="guides">
                <div className="section-heading">
                    <span className="section-eyebrow">STEP BY STEP</span>
                    <h2>
                        Quick guides
                        <br />
                        <span>for the common questions.</span>
                    </h2>
                </div>
                <div className="help-guides">
                    {GUIDES.map((g, i) => (
                        <details className="help-guide" key={g.title} open={i === 0}>
                            <summary>
                                <span>{g.title}</span>
                                <ChevronDown size={18} aria-hidden="true" />
                            </summary>
                            <ol>
                                {g.steps.map((s) => (
                                    <li key={s}>{s}</li>
                                ))}
                            </ol>
                        </details>
                    ))}
                </div>
                <p className="help-more">
                    Still stuck? <a href={supportTelHref}>Call {SUPPORT.phoneDisplay}</a> or{" "}
                    <a href={supportWhatsAppHref()} target="_blank" rel="noreferrer">
                        send us a WhatsApp
                    </a>
                    . New here? See <Link to="/how-it-works">how it works</Link>.
                </p>
            </section>

            <FinalCta eyebrow="READY WHEN YOU ARE">
                Set up your booking page today. If you get stuck, we’re a phone call away.
            </FinalCta>
        </>
    );
}

export default Help;
