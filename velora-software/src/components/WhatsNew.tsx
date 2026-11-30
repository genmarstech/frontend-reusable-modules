import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight } from "lucide-react";
import { Modal } from "./ui";
import { getWhatsNew, markWhatsNewSeen } from "../lib/api/releases";
import { formatReleaseDate } from "../lib/releases";
import type { Release } from "../types/releases";

// Ask once per page load, not on every business switch.
let checked = false;

/**
 * "What's new" after a major release: shown once to each owner who was here before it came out.
 * Closing it, or following one of its links, records that they have seen it (on the server,
 * so it does not come back on another phone or computer).
 */
export function WhatsNewDialog({ base }: { base: string }) {
    const [releases, setReleases] = useState<Release[]>([]);
    const navigate = useNavigate();

    useEffect(() => {
        if (checked) return;
        let active = true;
        // Let the workspace settle first, so the window is not the first thing that flashes in.
        // (Marked as checked only once the request goes out: StrictMode runs effects twice.)
        const timer = setTimeout(() => {
            checked = true;
            getWhatsNew()
                .then((data) => active && setReleases(data.releases || []))
                .catch(() => undefined);
        }, 900);
        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, []);

    const latest = releases[0];
    if (!latest) return null;
    const earlier = releases.length - 1;

    const close = () => {
        setReleases([]);
        markWhatsNewSeen(latest.version).catch(() => undefined);
    };
    const open = (page: string) => {
        close();
        navigate(`${base}/${page}`);
    };

    return (
        <Modal
            title={latest.title}
            subtitle={`What’s new · Version ${latest.version} · ${formatReleaseDate(latest.date)}`}
            onClose={close}
        >
            <div className="whats-new">
                <p className="whats-new-summary">{latest.summary}</p>
                <ol className="whats-new-list">
                    {latest.highlights.map((h, i) => (
                        <li key={h.title}>
                            <span className="whats-new-num" aria-hidden="true">
                                {i + 1}
                            </span>
                            <div>
                                <strong>{h.title}</strong>
                                <p>{h.body}</p>
                                {h.page && (
                                    <button type="button" className="whats-new-go" onClick={() => open(h.page)}>
                                        {h.action || "Take a look"} <ArrowRight size={14} aria-hidden="true" />
                                    </button>
                                )}
                            </div>
                        </li>
                    ))}
                </ol>
                {earlier > 0 && (
                    <p className="whats-new-earlier">
                        Plus {earlier} earlier {earlier === 1 ? "update" : "updates"} you may have missed.
                    </p>
                )}
                <div className="whats-new-actions">
                    <Link to="/whats-new" className="v-btn v-btn-ghost" onClick={close}>
                        See every update
                    </Link>
                    <button type="button" className="v-btn" onClick={close}>
                        Got it
                    </button>
                </div>
            </div>
        </Modal>
    );
}
