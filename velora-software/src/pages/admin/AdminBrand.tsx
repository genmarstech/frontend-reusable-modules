import { useEffect, useState, type ReactNode } from "react";
import { Check, Copy, Download, ExternalLink, Maximize2 } from "lucide-react";
import { Modal, PageHeader, Section, Spinner } from "../../components/ui";
import { copyText, toast } from "../../lib/dialogs";
import {
    CAPTIONS_URL,
    COLOURS,
    FONTS,
    LOGOS,
    PLATFORMS,
    POST_CATEGORIES,
    VIDEOS,
    VOICE,
    parseCaptions,
    postFiles,
    type Asset,
    type Caption,
} from "./brandKit";
import "../../styles/admin-brand.css";

const fileName = (a: { file: string; download?: string }) => a.download || a.file.split("/").pop() || "velora";

const JUMP = [
    ["logos", "Logos & icons"],
    ["colours", "Colours & fonts"],
    ["profiles", "Social profiles"],
    ["posts", "Post kit"],
    ["videos", "Videos"],
    ["voice", "Voice"],
] as const;

type Preview = { src: string; title: string; size: string; download: string; dark?: boolean };

/** Copy a value and confirm with a toast; falls back to the in-app copy dialog. */
function CopyButton({ value, label, small = true }: { value: string; label: string; small?: boolean }) {
    const [done, setDone] = useState(false);
    return (
        <button
            type="button"
            className={`v-btn v-btn-ghost ${small ? "v-btn-small" : ""} brk-copy`}
            onClick={async () => {
                if (await copyText(value, label)) {
                    setDone(true);
                    toast(`Copied ${value.length > 40 ? label.toLowerCase() : value}`);
                    window.setTimeout(() => setDone(false), 1600);
                }
            }}
            aria-label={label}
            title={label}
        >
            {done ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            {small ? null : "Copy"}
        </button>
    );
}

function DownloadLink({ file, name, children }: { file: string; name: string; children?: ReactNode }) {
    return (
        <a className="v-btn v-btn-ghost v-btn-small" href={file} download={name}>
            <Download size={14} aria-hidden="true" />
            {children ?? "Download"}
        </a>
    );
}

function AssetCard({ a, onPreview }: { a: Asset; onPreview: (p: Preview) => void }) {
    const name = fileName(a);
    return (
        <figure className={`brk-card ${a.wide ? "brk-card-wide" : ""}`}>
            <button
                type="button"
                className={`brk-thumb ${a.dark ? "brk-thumb-dark" : ""}`}
                onClick={() => onPreview({ src: a.file, title: a.label, size: a.size, download: name, dark: a.dark })}
                aria-label={`Preview ${a.label}`}
            >
                <img src={a.file} alt="" loading="lazy" />
                <span className="brk-zoom" aria-hidden="true"><Maximize2 size={14} /></span>
            </button>
            <figcaption>
                <div className="brk-card-head">
                    <strong>{a.label}</strong>
                    <span className="brk-size">{a.size}</span>
                </div>
                <p>{a.use}</p>
                <div className="brk-actions">
                    <DownloadLink file={a.file} name={name} />
                    <code className="brk-name" title={name}>{name}</code>
                </div>
            </figcaption>
        </figure>
    );
}

function PostKit({ onPreview }: { onPreview: (p: Preview) => void }) {
    const [cat, setCat] = useState<string>("launch");
    const [captions, setCaptions] = useState<Record<string, Caption[]> | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let active = true;
        fetch(CAPTIONS_URL)
            .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
            .then((md) => active && setCaptions(parseCaptions(md)))
            .catch(() => active && setFailed(true));
        return () => {
            active = false;
        };
    }, []);

    const files = postFiles(cat);
    const label = POST_CATEGORIES.find(([k]) => k === cat)?.[1] || cat;
    const caps = captions?.[cat] || [];

    return (
        <>
            <div className="v-chips brk-cats" role="tablist" aria-label="Post category">
                {POST_CATEGORIES.map(([k, l]) => (
                    <button key={k} type="button" role="tab" aria-selected={cat === k} className={`v-chip ${cat === k ? "active" : ""}`} onClick={() => setCat(k)}>
                        {l}
                    </button>
                ))}
            </div>
            <div className="brk-posts">
                <div className="brk-post-images">
                    {(["square", "story"] as const).map((kind) => {
                        const f = files[kind];
                        const name = `velora-${cat}-${kind}.jpg`;
                        return (
                            <figure key={kind} className={`brk-post brk-post-${kind}`}>
                                <button
                                    type="button"
                                    className="brk-thumb"
                                    onClick={() => onPreview({ src: f.file, title: `${label}, ${kind === "square" ? "feed post" : "story"}`, size: f.size, download: name })}
                                    aria-label={`Preview ${label} ${kind}`}
                                >
                                    <img src={f.thumb} alt="" loading="lazy" />
                                    <span className="brk-zoom" aria-hidden="true"><Maximize2 size={14} /></span>
                                </button>
                                <figcaption>
                                    <div className="brk-card-head">
                                        <strong>{kind === "square" ? "Feed post" : "Story / Status"}</strong>
                                        <span className="brk-size">{f.size}</span>
                                    </div>
                                    <DownloadLink file={f.file} name={name} />
                                </figcaption>
                            </figure>
                        );
                    })}
                </div>
                <div className="brk-captions">
                    <h3>Captions for {label}</h3>
                    {failed ? (
                        <p className="adm-muted">The captions file could not be loaded. Refresh to try again.</p>
                    ) : captions === null ? (
                        <Spinner />
                    ) : caps.length === 0 ? (
                        <p className="adm-muted">No captions written for this category yet.</p>
                    ) : (
                        caps.map((c) => (
                            <div key={c.platform} className="brk-caption">
                                <div className="brk-card-head">
                                    <strong>{c.platform}</strong>
                                    <CopyButton value={c.text} label={`Copy ${c.platform} caption`} small={false} />
                                </div>
                                <pre>{c.text}</pre>
                            </div>
                        ))
                    )}
                    <a className="adm-side-link" href={CAPTIONS_URL} download="velora-captions.md">
                        <Download size={14} aria-hidden="true" /> All captions (captions.md)
                    </a>
                </div>
            </div>
        </>
    );
}

export default function AdminBrand() {
    const [preview, setPreview] = useState<Preview | null>(null);

    return (
        <div className="dashboard-overview brk">
            <PageHeader
                title="Brand assets"
                text="Everything the team needs to show Velora the same way everywhere: logos, colours, social pictures, posts and videos. Click a picture to see it full size."
            />
            <nav className="v-chips brk-jump" aria-label="Jump to">
                {JUMP.map(([id, l]) => (
                    <a key={id} className="v-chip" href={`#brk-${id}`}>{l}</a>
                ))}
            </nav>

            <div id="brk-logos">
                <Section title="Logos & icons" text="Never recolour, stretch or outline the mark, and never set the wordmark in another font.">
                    <div className="brk-grid">
                        {LOGOS.map((a) => (
                            <AssetCard key={a.file} a={a} onPreview={setPreview} />
                        ))}
                    </div>
                </Section>
            </div>

            <div id="brk-colours">
                <Section title="Colours" text="Click a hex code to copy it.">
                    <div className="brk-swatches">
                        {COLOURS.map((c) => (
                            <div key={c.hex} className="brk-swatch">
                                <div className={`brk-chip ${c.light ? "brk-chip-light" : ""}`} style={{ background: c.hex }} />
                                <div className="brk-swatch-body">
                                    <strong>{c.name}</strong>
                                    <small>{c.role}</small>
                                    <button
                                        type="button"
                                        className="brk-hex"
                                        onClick={async () => {
                                            if (await copyText(c.hex, `Copy ${c.name}`)) toast(`Copied ${c.hex}`);
                                        }}
                                        title={`Copy ${c.hex}`}
                                    >
                                        <code>{c.hex}</code>
                                        <Copy size={13} aria-hidden="true" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </Section>
                <Section title="Fonts" text="Both are free on Google Fonts.">
                    <div className="brk-fonts">
                        {FONTS.map((f) => (
                            <div key={f.name} className="brk-font">
                                <p className={f.name === "DM Sans" ? "brk-sample-sans" : "brk-sample-serif"}>
                                    {f.sample} {f.italic && <em>{f.italic}</em>}
                                </p>
                                <div className="brk-card-head">
                                    <strong>{f.name}</strong>
                                    <a className="adm-side-link" href={f.link} target="_blank" rel="noreferrer">
                                        Google Fonts <ExternalLink size={13} aria-hidden="true" />
                                    </a>
                                </div>
                                <p className="brk-muted">{f.use}</p>
                                <div className="brk-actions">
                                    <code className="brk-name">{f.css}</code>
                                    <CopyButton value={f.css} label={`Copy ${f.name} CSS`} />
                                </div>
                            </div>
                        ))}
                    </div>
                </Section>
            </div>

            <div id="brk-profiles">
                <Section title="Social profiles" text="Profile pictures and banners for each platform, sized so nothing important is cropped.">
                    <div className="brk-platforms">
                        {PLATFORMS.map((p) => (
                            <div key={p.name} className={`brk-platform ${p.assets.length > 1 ? "brk-platform-wide" : ""}`}>
                                <div className="brk-platform-head">
                                    <h3>{p.name}</h3>
                                    <p>{p.note}</p>
                                </div>
                                <div className="brk-grid">
                                    {p.assets.map((a) => (
                                        <AssetCard key={a.file + a.label} a={a} onPreview={setPreview} />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </Section>
            </div>

            <div id="brk-posts">
                <Section title="Social post kit" text="A feed post and a story for each category, with captions ready to paste. Photos are stock: never present them as real Velora customers.">
                    <PostKit onPreview={setPreview} />
                </Section>
            </div>

            <div id="brk-videos">
                <Section title="Explainer video" text="The 74-second explainer, compressed for sharing. Ask for the full-quality masters if a site rejects these.">
                    <div className="brk-videos">
                        {VIDEOS.map((v) => (
                            <figure key={v.file} className={`brk-video ${v.tall ? "brk-video-tall" : ""}`}>
                                <video src={v.file} poster={v.poster} controls preload="none" playsInline />
                                <figcaption>
                                    <div className="brk-card-head">
                                        <strong>{v.label}</strong>
                                        <span className="brk-size">{v.size}</span>
                                    </div>
                                    <p>{v.use}</p>
                                    <div className="brk-actions">
                                        <DownloadLink file={v.file} name={v.download} />
                                        <DownloadLink file={v.poster} name={v.download.replace(".mp4", "-poster.jpg")}>
                                            Poster
                                        </DownloadLink>
                                    </div>
                                </figcaption>
                            </figure>
                        ))}
                    </div>
                </Section>
            </div>

            <div id="brk-voice">
                <Section title="Voice & naming">
                    <ul className="brk-voice">
                        {VOICE.map((v) => (
                            <li key={v}>{v}</li>
                        ))}
                    </ul>
                </Section>
            </div>

            {preview && (
                <Modal title={preview.title} subtitle={preview.size} onClose={() => setPreview(null)} wide>
                    <div className={`brk-preview ${preview.dark ? "brk-thumb-dark" : ""}`}>
                        <img src={preview.src} alt={preview.title} />
                    </div>
                    <div className="v-form-actions">
                        <button type="button" className="v-btn v-btn-ghost" onClick={() => setPreview(null)}>
                            Close
                        </button>
                        <a className="v-btn" href={preview.src} download={preview.download}>
                            <Download size={15} aria-hidden="true" /> Download
                        </a>
                    </div>
                </Modal>
            )}
        </div>
    );
}
