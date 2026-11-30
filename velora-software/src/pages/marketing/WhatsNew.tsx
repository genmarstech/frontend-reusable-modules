import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Spinner } from "../../components/ui";
import { getReleases } from "../../lib/api/releases";
import { formatReleaseDate, KIND_LABELS } from "../../lib/releases";
import { usePageMeta } from "../../lib/usePageMeta";
import { APP_VERSION } from "../../lib/version";
import type { Release } from "../../types/releases";

/** Every Velora release, newest first. Notes come from the API (backend releases/catalog.py). */
function WhatsNew() {
    usePageMeta("What’s new", "Every Velora update for salons, spas, barbershops and beauty professionals, newest first.");
    const [releases, setReleases] = useState<Release[] | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let active = true;
        getReleases()
            .then((data) => active && setReleases(data.releases))
            .catch(() => active && setFailed(true));
        return () => {
            active = false;
        };
    }, []);

    return (
        <article className="releases-page">
            <span className="section-eyebrow">WHAT’S NEW</span>
            <h1>What’s new in Velora</h1>
            <p className="legal-intro">
                Every update, newest first. When there is a big one, you’ll also see it in your workspace the next time
                you sign in.
            </p>

            {failed && <p className="releases-note">We couldn’t load the updates just now. Please try again in a moment.</p>}
            {!releases && !failed && <Spinner label="Loading updates..." />}

            {releases && (
                <ol className="releases-list">
                    {releases.map((r) => (
                        <li key={r.version} className={`release-card is-${r.kind}`} id={`v${r.version}`}>
                            <div className="release-meta">
                                <span className="release-version">Version {r.version}</span>
                                <span>{formatReleaseDate(r.date)}</span>
                                <span className="release-kind">{KIND_LABELS[r.kind] || r.kind}</span>
                            </div>
                            <h2>{r.title}</h2>
                            <p className="release-summary">{r.summary}</p>
                            <ul>
                                {r.highlights.map((h) => (
                                    <li key={h.title}>
                                        <strong>{h.title}.</strong> {h.body}
                                    </li>
                                ))}
                            </ul>
                        </li>
                    ))}
                </ol>
            )}

            <p className="releases-note">
                This site is running version {APP_VERSION}. Run a business on Velora?{" "}
                <Link to="/login">Log in</Link> to try what’s new.
            </p>
        </article>
    );
}

export default WhatsNew;
