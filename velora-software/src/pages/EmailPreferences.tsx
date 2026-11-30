import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import StatusPage from "../components/StatusPage";
import { LostArt, MessagesArt, SuccessArt } from "../components/Illustrations";
import { Spinner } from "../components/ui";
import { setEmailPreferences } from "../lib/api/releases";
import { usePageMeta } from "../lib/usePageMeta";

/**
 * Opened from "Stop update emails" in a release email. The link turns update emails off
 * straight away; the owner can turn them back on here. Booking emails are not affected.
 */
function EmailPreferences() {
    usePageMeta("Email preferences");
    const [params] = useSearchParams();
    const token = params.get("token") || "";
    const [state, setState] = useState<{ email: string; subscribed: boolean } | null>(null);
    const [failed, setFailed] = useState(!token);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!token) return;
        let active = true;
        // Opening the link is the request: turn them off, then offer to undo.
        setEmailPreferences(token, false)
            .then((prefs) => active && setState(prefs))
            .catch(() => active && setFailed(true));
        return () => {
            active = false;
        };
    }, [token]);

    const change = async (subscribed: boolean) => {
        setSaving(true);
        try {
            setState(await setEmailPreferences(token, subscribed));
        } catch {
            setFailed(true);
        } finally {
            setSaving(false);
        }
    };

    if (failed) {
        return (
            <StatusPage
                art={<LostArt />}
                title="This link isn’t working"
                text="It may have been copied only in part. Use the link at the bottom of the latest Velora update email."
            >
                <Link to="/" className="v-btn">Go to Velora</Link>
            </StatusPage>
        );
    }

    if (!state) {
        return (
            <main className="v-status-page" id="main">
                <Spinner label="Updating your email preferences..." />
            </main>
        );
    }

    return state.subscribed ? (
        <StatusPage
            art={<MessagesArt />}
            title="You’ll hear about big updates"
            text={`We’ll email ${state.email} when Velora gets a major update. You can stop these any time from the same link.`}
        >
            <Link to="/whats-new" className="v-btn">See what’s new</Link>
        </StatusPage>
    ) : (
        <StatusPage
            art={<SuccessArt />}
            title="Update emails are off"
            text={`We won’t email ${state.email} about new Velora updates. Booking emails, reminders and password resets still arrive as usual.`}
        >
            <button type="button" className="v-btn v-btn-ghost" disabled={saving} onClick={() => change(true)}>
                {saving ? "Saving..." : "Keep getting updates"}
            </button>
            <Link to="/whats-new" className="v-btn">See what’s new</Link>
        </StatusPage>
    );
}

export default EmailPreferences;
