import { CATEGORY_CODE, CATEGORY_TYPE, isCategorySlug, type CategoryCode, type CategorySlug } from "./categoryLinks";

/**
 * Remembers which category page (/salon, /tattoo ...) someone came from, so the
 * business form in onboarding opens with that category picked. It lives in
 * localStorage because sign-up can pass through Google and an M-Pesa payment
 * before onboarding, and it expires after a week so an old visit doesn't stick.
 */
const KEY = "velora.signupCategory";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function rememberSignupCategory(slug: CategorySlug) {
    try {
        localStorage.setItem(KEY, JSON.stringify({ slug, at: Date.now() }));
    } catch {
        // Private mode or storage blocked: onboarding just starts with no category.
    }
}

export function readSignupCategory(): { slug: CategorySlug; code: CategoryCode; type: string | null } | null {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY) || "null");
        if (!saved || !isCategorySlug(saved.slug) || Date.now() - Number(saved.at) > MAX_AGE_MS) return null;
        const slug = saved.slug as CategorySlug;
        return { slug, code: CATEGORY_CODE[slug], type: CATEGORY_TYPE[slug] };
    } catch {
        return null;
    }
}

export function forgetSignupCategory() {
    try {
        localStorage.removeItem(KEY);
    } catch {
        // Nothing to clear.
    }
}
