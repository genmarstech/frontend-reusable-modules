import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, ChevronLeft, ChevronRight, X } from "lucide-react";

import { mediaUrl } from "../lib/api/bookings";
import type { PublicWorkPhoto } from "../types/work";
import { resetPageZoom } from "../lib/zoom";

const FIRST_ROWS = 8;

/**
 * "Our work" on the public booking page: the business's photos in a grid, a full-screen
 * view with swipe and arrow keys, and "Book this" for photos linked to a bookable service.
 * Styles: styles/work.css (.bkx-work).
 */
export function WorkGallery({
    businessName,
    photos,
    canBook,
    onBook,
}: {
    businessName: string;
    photos: PublicWorkPhoto[];
    /** Whether the service id can be booked right now. */
    canBook: (serviceId: number) => boolean;
    onBook: (serviceId: number) => void;
}) {
    const [open, setOpen] = useState<number | null>(null);
    const [all, setAll] = useState(false);
    if (!photos.length) return null;
    const shown = all ? photos : photos.slice(0, FIRST_ROWS);

    return (
        <section className="bkx-work" id="our-work" aria-labelledby="our-work-title">
            <div className="bkx-work-head">
                <div>
                    <span className="bkx-work-eyebrow">Gallery</span>
                    <h2 id="our-work-title">Our work</h2>
                    <p>A look at what {businessName} does. Tap a photo to see it up close.</p>
                </div>
            </div>
            <ul className="bkx-work-grid">
                {shown.map((p, i) => (
                    <li key={p.id}>
                        <button type="button" onClick={() => setOpen(i)} aria-label={p.caption || `Photo ${i + 1}`}>
                            <img src={mediaUrl(p.thumbnail) || ""} alt={p.caption} loading="lazy" decoding="async" width={p.width || undefined} height={p.height || undefined} />
                            {(p.caption || p.service_name) && (
                                <span className="bkx-work-cap">
                                    {p.service_name && <small>{p.service_name}</small>}
                                    {p.caption && <span>{p.caption}</span>}
                                </span>
                            )}
                        </button>
                    </li>
                ))}
            </ul>
            {photos.length > FIRST_ROWS && (
                <div className="bkx-work-more">
                    <button type="button" className="bkx-pill" onClick={() => setAll(!all)}>
                        {all ? "Show fewer" : `See all ${photos.length} photos`}
                    </button>
                </div>
            )}
            {open !== null && (
                <Lightbox
                    photos={photos}
                    index={open}
                    setIndex={setOpen}
                    onClose={() => setOpen(null)}
                    canBook={canBook}
                    onBook={(id) => {
                        setOpen(null);
                        onBook(id);
                    }}
                />
            )}
        </section>
    );
}

function Lightbox({
    photos,
    index,
    setIndex,
    onClose,
    canBook,
    onBook,
}: {
    photos: PublicWorkPhoto[];
    index: number;
    setIndex: (i: number) => void;
    onClose: () => void;
    canBook: (serviceId: number) => boolean;
    onBook: (serviceId: number) => void;
}) {
    const photo = photos[index];
    const many = photos.length > 1;
    const go = useCallback((by: number) => setIndex((index + by + photos.length) % photos.length), [index, photos.length, setIndex]);
    const touch = useRef<number | null>(null);
    const closeBtn = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
            else if (e.key === "ArrowRight" && many) go(1);
            else if (e.key === "ArrowLeft" && many) go(-1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [go, many, onClose]);

    useEffect(() => {
        const previous = document.activeElement as HTMLElement | null;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        resetPageZoom();
        closeBtn.current?.focus();
        return () => {
            document.body.style.overflow = overflow;
            previous?.focus?.();
        };
    }, []);

    // Load the neighbours so swiping feels instant.
    useEffect(() => {
        if (!many) return;
        [photos[(index + 1) % photos.length], photos[(index - 1 + photos.length) % photos.length]].forEach((p) => {
            const img = new Image();
            img.src = mediaUrl(p.image) || "";
        });
    }, [index, many, photos]);

    const bookable = photo.service !== null && canBook(photo.service);

    return createPortal(
        <div
            className="bkx-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={photo.caption || "Photo"}
            onClick={(e) => e.target === e.currentTarget && onClose()}
            onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
                if (touch.current === null || !many) return;
                const dx = e.changedTouches[0].clientX - touch.current;
                touch.current = null;
                if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
            }}
        >
            <button ref={closeBtn} type="button" className="bkx-lb-close" onClick={onClose} aria-label="Close">
                <X size={22} />
            </button>
            {many && (
                <>
                    <button type="button" className="bkx-lb-nav is-prev" onClick={() => go(-1)} aria-label="Previous photo"><ChevronLeft size={26} /></button>
                    <button type="button" className="bkx-lb-nav is-next" onClick={() => go(1)} aria-label="Next photo"><ChevronRight size={26} /></button>
                </>
            )}
            <figure className="bkx-lb-figure">
                <img key={photo.id} src={mediaUrl(photo.image) || ""} alt={photo.caption} />
                <figcaption>
                    <div>
                        {photo.service_name && <small>{photo.service_name}</small>}
                        {photo.caption && <p>{photo.caption}</p>}
                        {many && <span className="bkx-lb-count">{index + 1} / {photos.length}</span>}
                    </div>
                    {bookable && (
                        <button type="button" className="v-btn" onClick={() => onBook(photo.service as number)}>
                            Book this <ArrowRight size={16} />
                        </button>
                    )}
                </figcaption>
            </figure>
        </div>,
        document.body
    );
}
