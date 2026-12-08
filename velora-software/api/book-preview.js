/**
 * Link previews for booking links (/book/<slug>), for bots only.
 *
 * WhatsApp, Instagram, Facebook, X and Telegram build a preview from a page's tags without running
 * JavaScript, so every booking link used to preview as Velora's generic card. vercel.json sends
 * /book/<slug> here ONLY when the user-agent is a link-preview bot or search crawler (a "has"
 * condition on the rewrite). People never reach this function: they get app.html as always, so
 * if this ever fails, booking pages keep working and only the preview falls back.
 *
 * Plain JavaScript with no imports on purpose: nothing to bundle or resolve on Vercel.
 * (December 2026: a Routing Middleware version ran for every visitor and took booking pages
 * down with 500 MIDDLEWARE_INVOCATION_FAILED. Do not move this back into middleware.)
 */

const SITE_URL = (process.env.VITE_SITE_URL || 'https://getvelora.co.ke').replace(/\/+$/, '')
const API_URL = (process.env.VITE_API_URL || 'https://api.getvelora.co.ke/').replace(/\/*$/, '/')
const SITE_NAME = 'Velora Bookings'

const esc = (text) =>
  String(text ?? '').replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

/** The booking page's own top photo by business type (SC, BSC, SP, BCC, SPC), as 1200x630 JPEGs. */
const CATEGORY_IMAGE = { BSC: 'barber', BCC: 'clinic' }

const absolute = (url) => (/^https?:\/\//.test(url) ? url : `${SITE_URL}${url.startsWith('/') ? '' : '/'}${url}`)

/** One line under the name: the business's own words, else what they offer. */
export function previewDescription(business) {
  const own = String(business.business_description || '').replace(/\s+/g, ' ').trim()
  if (own) return own.length > 200 ? `${own.slice(0, 197).replace(/\s+\S*$/, '')}...` : own
  const names = (business.services || []).map((s) => String(s.service_name || '').trim()).filter(Boolean)
  const offer = names.length ? `${names.slice(0, 3).join(', ')}${names.length > 3 ? ' and more' : ''}. ` : ''
  return `${offer}Book your appointment at ${business.business_name} online: pick a service and a time that suits you.`
}

/** First "Our work" photo, else the logo, else the category photo. */
export function previewImage(business) {
  const photo = (business.work || []).find((w) => w && w.image)
  if (photo) return { url: absolute(photo.image), width: photo.width, height: photo.height, large: true }
  if (business.business_logo) return { url: absolute(business.business_logo), large: false }
  const name = CATEGORY_IMAGE[business.business_category] || 'spa'
  return { url: `${SITE_URL}/images/booking/og-${name}.jpg`, width: 1200, height: 630, large: true }
}

/** Velora's own preview, for a link we could not look up. Still a valid page for the bot. */
function genericPage(url) {
  const title = `${SITE_NAME} · Book online`
  const description = 'Book your appointment online with Velora Bookings.'
  return page({ url, title, description, image: { url: `${SITE_URL}/og-image.png`, width: 1200, height: 630, large: true }, robots: 'noindex', body: '' })
}

function page({ url, title, description, image, robots, body, jsonLd }) {
  const size = image.width && image.height ? `<meta property="og:image:width" content="${esc(image.width)}" />\n<meta property="og:image:height" content="${esc(image.height)}" />\n` : ''
  return `<!doctype html>
<html lang="en-KE">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<meta name="robots" content="${robots}" />
<link rel="canonical" href="${esc(url)}" />
<link rel="icon" href="/favicon.ico" sizes="32x32" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="${SITE_NAME}" />
<meta property="og:locale" content="en_KE" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${esc(url)}" />
<meta property="og:image" content="${esc(image.url)}" />
${size}<meta property="og:image:alt" content="${esc(title)}" />
<meta name="twitter:card" content="${image.large ? 'summary_large_image' : 'summary'}" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="${esc(image.url)}" />
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replaceAll('<', '\\u003c')}</script>\n` : ''}</head>
<body>
${body}
</body>
</html>
`
}

export function businessPage(business) {
  const url = `${SITE_URL}/book/${encodeURIComponent(business.slug)}`
  const name = business.business_name
  const description = previewDescription(business)
  const image = previewImage(business)
  const services = (business.services || []).slice(0, 30)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${url}#business`,
    name,
    url,
    description,
    ...(business.business_logo ? { logo: absolute(business.business_logo) } : {}),
    image: image.url,
    potentialAction: { '@type': 'ReserveAction', target: url },
    provider: { '@id': `${SITE_URL}/#organization` },
  }
  const body = `<main>
<h1>${esc(name)}</h1>
${business.business_category_label ? `<p>${esc(business.business_category_label)}</p>\n` : ''}<p>${esc(description)}</p>
${services.length ? `<h2>Services</h2>\n<ul>\n${services.map((s) => `<li>${esc(s.service_name)}${Number(s.price) ? `: KES ${Number(s.price)}` : ''}</li>`).join('\n')}\n</ul>\n` : ''}<p><a href="${esc(url)}">Book an appointment at ${esc(name)}</a></p>
</main>`
  return page({ url, title: `${name} · Book online`, description, image, robots: 'index, follow', body, jsonLd })
}

const html = (body, maxAge) =>
  new Response(body, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': `public, max-age=0, s-maxage=${maxAge}, stale-while-revalidate=86400`,
    },
  })

export async function GET(request) {
  let slug = ''
  try {
    slug = new URL(request.url).searchParams.get('slug') || ''
  } catch {
    // keep the generic page
  }
  const url = `${SITE_URL}/book/${encodeURIComponent(slug)}`
  try {
    if (!slug) return html(genericPage(url), 60)
    const res = await fetch(`${API_URL}bk/public/${encodeURIComponent(slug)}/`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return html(genericPage(url), 60)
    const business = await res.json()
    if (!business || !business.business_name) return html(genericPage(url), 60)
    return html(businessPage({ ...business, slug: business.slug || slug }), 600)
  } catch {
    return html(genericPage(url), 60)
  }
}
