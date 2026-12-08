import { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import { Alert, EmptyState, PageHeader, Section, Spinner } from "../../components/ui";
import { SuccessArt } from "../../components/Illustrations";
import { adminError, adminErrors, bulkUpdateErrors, updateError } from "../../lib/api/ops";
import { handleApiError } from "../../lib/api/handleErrors";
import { toast } from "../../lib/dialogs";
import { Facts, MoreButton, Pill, SearchBox, When } from "./shared";
import { exact, useFilters, useLoad, usePaged } from "./adminData";

const SOURCES = [
    ["", "All"],
    ["frontend", "Browser"],
    ["backend", "Server"],
    ["api", "Rejected requests"],
] as const;

const STATUS_TABS = [
    ["open", "Open"],
    ["resolved", "Resolved"],
    ["ignored", "Ignored"],
    ["all", "All"],
] as const;

export function AdminErrors() {
    const [f, set] = useFilters(["status", "source", "q", "regressed"] as const);
    const status = f.status || "open";
    const { rows, count, counts, next, more, busy, error, reload } = usePaged(
        (offset) => adminErrors({ ...f, status, offset }),
        [status, f.source, f.q, f.regressed]
    );
    const [picked, setPicked] = useState<number[]>([]);

    const bulk = async (to: string) => {
        try {
            const r = await bulkUpdateErrors(picked, to);
            toast(`${r.updated} ${r.updated === 1 ? "error" : "errors"} marked ${to}.`);
            setPicked([]);
            reload();
        } catch (e) {
            toast(handleApiError(e).message, "error");
        }
    };

    return (
        <div className="dashboard-overview">
            <PageHeader
                title="Errors"
                text="Crashes in people’s browsers, server errors, failed background jobs, and requests Velora turned down. Repeats of the same problem are grouped."
            />
            <div className="v-tabs adm-tabs" role="tablist">
                {STATUS_TABS.map(([k, label]) => (
                    <button key={k} type="button" role="tab" aria-selected={status === k} className={status === k ? "active" : ""} onClick={() => set("status", k === "open" ? "" : k)}>
                        {label}
                        {k !== "all" && counts[k] !== undefined && <span className="adm-tab-count">{counts[k]}</span>}
                    </button>
                ))}
            </div>
            <div className="v-filters adm-filters">
                <SearchBox value={f.q} onChange={(v) => set("q", v)} placeholder="Search errors, pages, routes..." />
                <div className="v-chips">
                    {SOURCES.map(([k, label]) => (
                        <button key={k} type="button" className={`v-chip ${f.source === k ? "active" : ""}`} onClick={() => set("source", k)}>
                            {label}
                        </button>
                    ))}
                    {f.regressed && (
                        <button type="button" className="v-chip active" onClick={() => set("regressed", "")}>
                            Came back ×
                        </button>
                    )}
                </div>
            </div>
            <Alert>{error}</Alert>
            {picked.length > 0 && (
                <div className="adm-bulkbar">
                    <span>{picked.length} selected</span>
                    <button type="button" className="v-btn v-btn-small" onClick={() => bulk("resolved")}>Mark resolved</button>
                    <button type="button" className="v-btn v-btn-ghost v-btn-small" onClick={() => bulk("ignored")}>Ignore</button>
                    <button type="button" className="v-link" onClick={() => setPicked([])}>Clear</button>
                </div>
            )}
            <Section title="Grouped errors" badge={rows ? `${count}` : undefined}>
                {rows === null ? (
                    <Spinner />
                ) : rows.length === 0 ? (
                    <EmptyState art={<SuccessArt />} title={status === "open" ? "No open errors" : "Nothing here"} text="When something breaks for someone, it shows up here within seconds." />
                ) : (
                    <>
                        <div className="v-table-wrap">
                            <table className="v-table v-table-stack adm-table">
                                <thead>
                                    <tr>
                                        <th className="adm-check-col">
                                            <input
                                                type="checkbox"
                                                aria-label="Select all"
                                                checked={picked.length === rows.length}
                                                onChange={(e) => setPicked(e.target.checked ? rows.map((r) => r.id) : [])}
                                            />
                                        </th>
                                        <th>Error</th>
                                        <th>Where</th>
                                        <th className="v-num">Times</th>
                                        <th className="v-num">People</th>
                                        <th>Last seen</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((e) => (
                                        <tr key={e.id}>
                                            <td className="adm-check-col" data-label="">
                                                <input
                                                    type="checkbox"
                                                    aria-label={`Select ${e.title}`}
                                                    checked={picked.includes(e.id)}
                                                    onChange={(ev) => setPicked((p) => (ev.target.checked ? [...p, e.id] : p.filter((x) => x !== e.id)))}
                                                />
                                            </td>
                                            <td data-label="Error">
                                                <Link to={`/admin/errors/${e.id}`} className="adm-row-link adm-mono-title">{e.title}</Link>
                                                <small>
                                                    <Pill tone={e.source === "frontend" ? "blue" : e.source === "api" ? "grey" : "ink"}>{e.source_label}</Pill>{" "}
                                                    {e.level === "warning" && <Pill tone="amber">warning</Pill>} {e.regressed && <Pill tone="red">came back</Pill>}
                                                </small>
                                            </td>
                                            <td data-label="Where"><span className="adm-culprit">{e.culprit || "—"}</span></td>
                                            <td data-label="Times" className="v-num">{e.count}</td>
                                            <td data-label="People" className="v-num">{e.users ?? "—"}</td>
                                            <td data-label="Last seen"><When iso={e.last_seen} /></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <MoreButton next={next} busy={busy} onMore={more} shown={rows.length} total={count} />
                    </>
                )}
            </Section>
        </div>
    );
}

export function AdminErrorDetail() {
    const id = Number(useParams().errorId);
    const { data, setData, error } = useLoad(() => adminError(id), [id]);
    const [note, setNote] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    if (error) return <Alert>{error}</Alert>;
    if (!data) return <Spinner />;

    const change = async (status?: string) => {
        setSaving(true);
        try {
            const next = await updateError(id, { ...(status ? { status } : {}), note: note ?? data.note });
            setData(next);
            setNote(null);
            toast(status ? `Marked ${status}.` : "Note saved.");
        } catch (e) {
            toast(handleApiError(e).message, "error");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="dashboard-overview">
            <Link to="/admin/errors" className="adm-back"><ArrowLeft size={15} aria-hidden="true" /> All errors</Link>
            <PageHeader
                title={<span className="adm-mono-title adm-error-title">{data.title}</span>}
                text={`${data.source_label} · ${data.culprit || "unknown place"}`}
                actions={
                    <div className="adm-actions">
                        {data.status !== "resolved" && <button className="v-btn v-btn-small" disabled={saving} onClick={() => change("resolved")}>Mark resolved</button>}
                        {data.status !== "ignored" && <button className="v-btn v-btn-ghost v-btn-small" disabled={saving} onClick={() => change("ignored")}>Ignore</button>}
                        {data.status !== "open" && <button className="v-btn v-btn-ghost v-btn-small" disabled={saving} onClick={() => change("open")}>Open again</button>}
                    </div>
                }
            />
            <div className="adm-grid-2 adm-grid-wide-left">
                <Section title="What happened">
                    {data.message && !data.title.endsWith(data.message) && !data.stack.includes(data.message) && <pre className="adm-pre">{data.message}</pre>}
                    {data.stack ? <pre className="adm-pre adm-stack">{data.stack}</pre> : <p className="adm-muted">No stack trace for this one.</p>}
                </Section>
                <Section title="Summary">
                    <Facts
                        rows={[
                            ["Status", <Pill tone={data.status === "open" ? "red" : data.status === "resolved" ? "green" : "grey"}>{data.status === "open" ? "Open" : data.status === "resolved" ? "Resolved" : "Ignored"}</Pill>],
                            ["Times", data.count],
                            ["People affected", data.users ?? 0],
                            ["First seen", exact(data.first_seen)],
                            ["Last seen", exact(data.last_seen)],
                            ["Resolved by", data.resolved_by ? `${data.resolved_by.name}, ${exact(data.resolved_at)}` : "—"],
                        ]}
                    />
                    <label className="adm-note">
                        <span>Team note</span>
                        <textarea rows={3} value={note ?? data.note} onChange={(e) => setNote(e.target.value)} placeholder="Cause, fix, ticket..." />
                    </label>
                    {note !== null && note !== data.note && (
                        <button className="v-btn v-btn-small" disabled={saving} onClick={() => change()}>Save note</button>
                    )}
                </Section>
            </div>
            <Section title="Recent occurrences" text="The latest 50 are kept" badge={`${data.occurrences.length}`}>
                <div className="v-table-wrap">
                    <table className="v-table v-table-stack adm-table">
                        <thead>
                            <tr><th>When</th><th>Who</th><th>Page or request</th><th>Device</th><th>Version</th></tr>
                        </thead>
                        <tbody>
                            {data.occurrences.map((o) => (
                                <tr key={o.id}>
                                    <td data-label="When">{exact(o.created_at)}</td>
                                    <td data-label="Who">
                                        {o.user ? <Link to={`/admin/users/${o.user.id}`}>{o.user.email}</Link> : <span className="adm-muted">Guest</span>}
                                        {o.business && <small><Link to={`/admin/businesses/${o.business.id}`}>{o.business.name}</Link></small>}
                                    </td>
                                    <td data-label="Page">
                                        <span className="adm-culprit">{o.method} {o.url}</span>
                                        {o.status_code && <small>HTTP {o.status_code}</small>}
                                        {o.message && !data.title.endsWith(o.message) && <small className="adm-clip">{o.message}</small>}
                                    </td>
                                    <td data-label="Device"><small className="adm-ua">{o.user_agent || "—"}</small>{o.ip && <small>{o.ip}</small>}</td>
                                    <td data-label="Version">{o.release || "—"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Section>
        </div>
    );
}
