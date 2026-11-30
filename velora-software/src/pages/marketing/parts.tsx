import type { ComponentType, ReactNode } from "react";
import { Link } from "react-router";
import { ArrowRight } from "lucide-react";

/** The heading block at the top of each public page. */
export function PageIntro({
    eyebrow,
    title,
    accent,
    text,
    art: Art,
    photo,
}: {
    eyebrow: string;
    title: string;
    accent?: string;
    text: string;
    art?: ComponentType<{ className?: string }>;
    /** A licensed photo shown instead of the illustration. */
    photo?: string | null;
}) {
    return (
        <section className={`page-intro ${Art || photo ? "has-art" : ""}`}>
            <div className="page-intro-text">
                <span className="section-eyebrow">{eyebrow}</span>
                <h1>
                    {title}
                    {accent && (
                        <>
                            <br />
                            <span>{accent}</span>
                        </>
                    )}
                </h1>
                <p>{text}</p>
            </div>
            {photo ? (
                <img className="page-intro-photo" src={photo} alt="" width={1200} height={900} />
            ) : (
                Art && <Art className="page-intro-art" />
            )}
        </section>
    );
}

/** The dark green "get started" band that closes every public page. */
export function FinalCta({
    eyebrow = "YOUR NEXT CHAPTER STARTS HERE",
    to = "/register",
    children,
}: {
    eyebrow?: string;
    /** Where the button goes. Category pages pass /register?for=<category>. */
    to?: string;
    children?: ReactNode;
}) {
    return (
        <section className="final-cta">
            <span>{eyebrow}</span>
            <h2>
                Make room for what
                <br />
                <em>you do best.</em>
            </h2>
            <p>
                {children ||
                    "Let Velora keep the diary, send the reminders and tidy up the details, while you look after your clients."}
            </p>
            <Link to={to} className="cta-button">
                Get started with Velora <ArrowRight size={18} aria-hidden="true" />
            </Link>
        </section>
    );
}
