import { useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, ExternalLink } from "lucide-react";
import { Modal } from "./ui";
import {
    BookingArt,
    InsightsArt,
    MessagesArt,
    MpesaArt,
    PhoneBookingArt,
    ProfileTipArt,
    ServicesArt,
    SuccessArt,
    TeamArt,
} from "./Illustrations";

type Step = {
    eyebrow: string;
    title: string;
    body: string;
    points: string[];
    art: ReactNode;
    /** Dashboard page this step is about, e.g. "team" opens /dashboard/<business>/team. */
    page?: string;
    action?: string;
};

function steps(firstName: string): Step[] {
    return [
        {
            eyebrow: "Welcome",
            title: firstName ? `Welcome to Velora, ${firstName}` : "Welcome to Velora",
            body: "Your business is set up. Here is a quick look at what Velora does for you, so nothing good stays hidden. It takes about a minute.",
            points: ["Bookings day and night", "Reminders that cut no-shows", "Your whole team in one place"],
            art: <BookingArt />,
        },
        {
            eyebrow: "Your booking page",
            title: "Customers book themselves, any time",
            body: "Your page shows your services, prices and free times. Share the link on WhatsApp, Instagram or a QR code at the counter, and bookings arrive while you sleep.",
            points: ["No calls or DMs to juggle", "Customers pick the service, time and person", "Regulars rebook in one tap"],
            art: <PhoneBookingArt />,
        },
        {
            eyebrow: "WhatsApp alerts",
            title: "Everyone hears about every booking",
            body: "You and your customer get a message the moment a booking is made, moved or cancelled, and customers get a reminder before they come in.",
            points: ["Fewer no-shows", "Customers can book and rebook in WhatsApp or Telegram", "Email copies too"],
            art: <MessagesArt />,
            page: "channels",
            action: "Set up WhatsApp",
        },
        {
            eyebrow: "Your team",
            title: "Each person gets their own link",
            body: "Add your stylists, barbers or therapists. Each one gets a private link to their own day, and a WhatsApp message when a booking is made for them.",
            points: ["Customers choose their favourite person", "Staff see only their own appointments", "You still see everything"],
            art: <TeamArt />,
            page: "team",
            action: "Add your team",
        },
        {
            eyebrow: "Plans and M-Pesa",
            title: "Pay from your phone, no card needed",
            body: "Your plan renews with a simple M-Pesa prompt each month. Receipts and your renewal date are in Plan & billing, and Velora reminds you before it runs out.",
            points: ["Basic, Standard or Premium", "Switch when you grow", "Every receipt in one place"],
            art: <MpesaArt />,
            page: "plan",
            action: "Open Plan & billing",
        },
        {
            eyebrow: "Analytics",
            title: "See what is working",
            body: "Bookings per day, your busiest hours and days, how many visitors to your page go on to book, and how full your diary is.",
            points: ["Peak hours and busiest days", "Booking-page conversion", "Attendance and no-shows"],
            art: <InsightsArt />,
            page: "analytics",
            action: "View analytics",
        },
        {
            eyebrow: "Our work",
            title: "Show customers what you do",
            body: "Post photos of your best work on the Our work page. They appear on your booking page, and a photo linked to a service gets its own Book this button.",
            points: ["Newest first, in the order you choose", "Link a photo to a service", "Hide a photo any time"],
            art: <ProfileTipArt />,
            page: "work",
            action: "Add your work",
        },
        {
            eyebrow: "Tips as you go",
            title: "A booking page customers trust",
            body: "Beside your profile, services and opening hours you will find short illustrated tips: what to name a service, which photo to use, how to set your hours.",
            points: ["Clear service names and prices", "A logo and a photo", "Hours that match real life"],
            art: <ServicesArt />,
            page: "services",
            action: "Review your services",
        },
    ];
}

/**
 * The tour a new owner gets once, on their first visit to the workspace (after onboarding and
 * choosing a plan). It stands in for "What's new": everything is new to them, so release notes
 * would only describe changes to things they have never seen. Closing it at any step, or
 * following one of its links, counts as having seen it.
 */
export function WelcomeTour({
    ownerName,
    bookingUrl,
    onOpenPage,
    onClose,
}: {
    ownerName: string;
    bookingUrl: string;
    onOpenPage: (page: string) => void;
    onClose: () => void;
}) {
    const all = steps(ownerName.trim().split(/\s+/)[0] || "");
    const [index, setIndex] = useState(0);
    const [copied, setCopied] = useState(false);
    const done = index === all.length;
    const step = all[index];

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(bookingUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            window.prompt("Copy your booking link", bookingUrl);
        }
    };

    return (
        <Modal
            title={done ? "You are all set" : step.eyebrow}
            subtitle={done ? "Velora is ready for your first booking" : `${index + 1} of ${all.length}`}
            onClose={onClose}
        >
            <div className="welcome-tour" aria-live="polite">
                <div className="welcome-progress" aria-hidden="true">
                    {all.map((s, i) => (
                        <span key={s.eyebrow} className={i < index || done ? "is-done" : i === index ? "is-current" : ""} />
                    ))}
                </div>

                <div className="welcome-stage" key={index}>
                    <div className="welcome-art">{done ? <SuccessArt /> : step.art}</div>
                    {done ? (
                        <>
                            <h3>Share your link and take your first booking</h3>
                            <p className="welcome-body">
                                Send it to a few regulars today, or put it in your Instagram bio. You will get a WhatsApp
                                message the moment someone books.
                            </p>
                        </>
                    ) : (
                        <>
                            <h3>{step.title}</h3>
                            <p className="welcome-body">{step.body}</p>
                            <ul className="welcome-points">
                                {step.points.map((p) => (
                                    <li key={p}>
                                        <Check size={14} aria-hidden="true" /> {p}
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}

                    {(done || index === 1) && (
                        <div className="welcome-link">
                            <code title={bookingUrl}>{bookingUrl.replace(/^https?:\/\//, "")}</code>
                            <button type="button" className="v-btn v-btn-ghost" onClick={copy}>
                                {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                                {copied ? "Copied" : "Copy"}
                            </button>
                            <a className="v-btn v-btn-ghost" href={bookingUrl} target="_blank" rel="noreferrer">
                                <ExternalLink size={15} aria-hidden="true" /> Open
                            </a>
                        </div>
                    )}

                    {!done && step.page && (
                        <button type="button" className="whats-new-go" onClick={() => onOpenPage(step.page!)}>
                            {step.action} <ArrowRight size={14} aria-hidden="true" />
                        </button>
                    )}
                </div>

                <div className="welcome-actions">
                    {index > 0 ? (
                        <button type="button" className="v-btn v-btn-ghost" onClick={() => setIndex(index - 1)}>
                            <ArrowLeft size={15} aria-hidden="true" /> Back
                        </button>
                    ) : (
                        <button type="button" className="v-btn v-btn-ghost" onClick={onClose}>
                            Skip the tour
                        </button>
                    )}
                    {done ? (
                        <button type="button" className="v-btn" onClick={onClose}>
                            Go to my workspace
                        </button>
                    ) : (
                        <button type="button" className="v-btn" onClick={() => setIndex(index + 1)}>
                            {index === 0 ? "Show me" : "Next"} <ArrowRight size={15} aria-hidden="true" />
                        </button>
                    )}
                </div>
            </div>
        </Modal>
    );
}
