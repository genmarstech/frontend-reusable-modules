import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { copyText } from "../lib/dialogs";
import { socialBioLinks } from "../lib/socialLinks";

/**
 * Ready-made "link in bio" booking links for Instagram and TikTok, each with a
 * copy button and a one-line note on where it goes in the app.
 */
export function SocialBioLinks({ slug, compact = false }: { slug: string; compact?: boolean }) {
    const [copied, setCopied] = useState("");
    const links = socialBioLinks(slug);

    const copy = async (key: string, url: string, label: string) => {
        if (await copyText(url, `Copy your ${label} link`)) {
            setCopied(key);
            setTimeout(() => setCopied(""), 2000);
        }
    };

    return (
        <div className={`social-bio${compact ? " social-bio-compact" : ""}`}>
            <div className="social-bio-head">
                <strong>Link in bio</strong>
                <small>Put these on your profiles. Bookings from each one show under its app in Analytics.</small>
            </div>
            {links.map((l) => (
                <div className="social-bio-row" key={l.key}>
                    <span className={`social-bio-label social-bio-${l.key}`}>{l.label}</span>
                    <div className="share-link">
                        <input className="v-input" readOnly value={l.url} onFocus={(e) => e.target.select()} aria-label={`${l.label} bio link`} />
                        <button type="button" className="v-btn v-btn-small" onClick={() => copy(l.key, l.url, l.label)}>
                            {copied === l.key ? <Check size={14} /> : <Copy size={14} />} {copied === l.key ? "Copied" : "Copy"}
                        </button>
                    </div>
                    <p className="social-bio-how">{l.howTo}</p>
                </div>
            ))}
        </div>
    );
}
