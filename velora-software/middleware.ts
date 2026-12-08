/**
 * Link previews for booking links (/book/<slug>).
 *
 * The app is a single-page app: every booking link is served the same app.html, whose title,
 * description and picture are Velora's own. WhatsApp, Instagram, Facebook, X, Telegram and Google
 * do not run JavaScript, so a shared booking link used to preview as Velora (with the sample
 * "Good morning, Wanjiru" card) instead of the business that shared it.
 *
 * This Vercel Routing Middleware answers link-preview bots and search crawlers with a small page
 * carrying that business's own name, description, photo and structured data. People (browsers)
 * pass straight through to the app as before, so nothing changes for them.
 */
import { businessJsonLd, SEO_BRAND } from './src/lib/seo.ts'
import { bookingPreview, type PreviewBusiness } from './src/lib/bookingPreview.ts'

export const config = { matcher: '/book/:slug' }

/**
 * Link-preview bots and search crawlers. Instagram, Threads, Messenger and iMessage previews use
 * facebookexternalhit. Words that also appear in in-app browsers (Instagram, Snapchat, TikTok)
 * are left out on purpose, so a person tapping the link inside those apps still gets the app.
 */
export const BOT =
  /facebookexternalhit|facebookcatalog|facebot|meta-externalagent|whatsapp\/|twitterbot|linkedinbot|slackbot|telegrambot|discordbot|skypeuripreview|pinterestbot|redditbot|applebot|googlebot|google-inspectiontool|bingbot|duckduckbot|yandexbot|embedly|vkshare|iframely/i

const SITE_URL = (process.env.VITE_SITE_URL || 'https://getvelora.co.ke').replace(/\/+$/, '')
const API_URL = (process.env.VITE_API_URL || 'https://api.getvelora.co.ke/').replace(/\/*$/, '/')

/** Returning nothing carries on to the app (vercel.json rewrites /book/<slug> to app.html). */
const passThrough = () => undefined

export default async function middleware(request: Request): Promise<Response | undefined> {
  if (!BOT.test(request.headers.get('user-agent') || '')) return passThrough()

  const slug = decodeURIComponent(new URL(request.url).pathname.split('/')[2] || '')
  if (!slug) return passThrough()

  let business: PreviewBusiness
  try {
    const res = await fetch(`${API_URL}bk/public/${encodeURIComponent(slug)}/`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(4000),
    })
    // Unknown link: the app shows its own "not found" page.
    if (!res.ok) return passThrough()
    business = (await res.json()) as PreviewBusiness
  } catch {
    return passThrough()
  }

  const html = bookingPreview(business, {
    siteUrl: SITE_URL,
    siteName: SEO_BRAND.name,
    jsonLd: businessJsonLd(SITE_URL, {
      ...business,
      business_description: business.business_description || '',
      services: business.services || [],
    }),
  })
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // A changed name or photo shows in new previews within minutes.
      'cache-control': 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400',
      vary: 'user-agent',
    },
  })
}
