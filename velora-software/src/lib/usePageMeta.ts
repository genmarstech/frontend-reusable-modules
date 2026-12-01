import { useEffect } from "react";
import { PAGE_SEO } from "./seo";
import { pageTitle, SITE } from "./site";

function setMeta(selector: string, attr: "content" | "href", value: string) {
    const el = document.head.querySelector(selector);
    if (el) el.setAttribute(attr, value);
}

/** Finds or makes a <meta name=...> or <link rel=...> so pages served from the app shell get one too. */
function ensure(tag: "meta" | "link", key: "name" | "rel", value: string): Element {
    let el = document.head.querySelector(`${tag}[${key}="${value}"]`);
    if (!el) {
        el = document.createElement(tag);
        el.setAttribute(key, value);
        document.head.appendChild(el);
    }
    return el;
}

/**
 * Sets the tab title, and for public pages the description, canonical link and social preview text.
 *
 * A page that passes a description is public and may appear in search results. A page that
 * passes none (dashboard, sign in, personal links, 404) is marked noindex, so Google leaves it out.
 * `jsonLd` adds structured data about this page (for example a business on its booking page).
 */
export function usePageMeta(title?: string, description?: string, jsonLd?: object) {
    const ld = jsonLd ? JSON.stringify(jsonLd) : "";
    useEffect(() => {
        const fullTitle = pageTitle(title);
        document.title = fullTitle;
        const text = description || SITE.description;
        setMeta('meta[name="description"]', "content", text);
        setMeta('meta[property="og:title"]', "content", fullTitle);
        setMeta('meta[property="og:description"]', "content", text);
        setMeta('meta[name="twitter:title"]', "content", fullTitle);
        setMeta('meta[name="twitter:description"]', "content", text);
        const path = window.location.pathname.replace(/(.)\/+$/, "$1");
        const url = SITE.url + path;
        setMeta('meta[property="og:url"]', "content", url);
        ensure("link", "rel", "canonical").setAttribute("href", url);
        ensure("meta", "name", "robots").setAttribute("content", description ? "index, follow" : "noindex, follow");

        if (!ld) return;
        const script = document.createElement("script");
        script.type = "application/ld+json";
        script.dataset.page = "true";
        script.textContent = ld;
        document.head.appendChild(script);
        return () => script.remove();
    }, [title, description, ld]);
}

/** Title and description for a public page, from the shared list in seo.ts. */
export function usePublicPageMeta(path: keyof typeof PAGE_SEO & string) {
    const page = PAGE_SEO[path];
    usePageMeta(page?.title || undefined, page?.description);
}
