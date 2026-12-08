import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { CATEGORY_ALIASES, CATEGORY_SLUGS } from './src/lib/categoryLinks.ts'
import { PAGE_SEO, seoTitle, siteJsonLd } from './src/lib/seo.ts'

const CATEGORY_PATHS = new Set<string>(CATEGORY_SLUGS.map((slug) => `/${slug}`))
for (const path of CATEGORY_PATHS) {
  if (!PAGE_SEO[path]) throw new Error(`Add a title and description for ${path} to PAGE_SEO in src/lib/seo.ts`)
}

// The product version (see CHANGELOG.md), shown in the workspace sidebar and the site footer.
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

// Public pages that should appear in search results, with their titles and descriptions.
const PUBLIC_PAGES = Object.keys(PAGE_SEO)

const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

/** Swaps the content of one <meta>/<link> tag in index.html, found by its attribute (name, property or rel). */
function setTag(html: string, attr: string, key: string, valueAttr: 'content' | 'href', value: string) {
  const tag = new RegExp(`(<(?:meta|link) ${attr}="${key}" ${valueAttr}=")[^"]*(")`)
  if (!tag.test(html)) throw new Error(`index.html is missing <… ${attr}="${key}">`)
  return html.replace(tag, `$1${escapeHtml(value)}$2`)
}

/** index.html with one page's title, description, canonical link and social previews filled in. */
function pageHtml(html: string, url: string, path: string) {
  const { title, description } = PAGE_SEO[path]
  const fullTitle = seoTitle(title)
  const pageUrl = path === '/' ? `${url}/` : `${url}${path}`
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(fullTitle)}</title>`)
  html = setTag(html, 'name', 'description', 'content', description)
  html = setTag(html, 'property', 'og:title', 'content', fullTitle)
  html = setTag(html, 'property', 'og:description', 'content', description)
  html = setTag(html, 'name', 'twitter:title', 'content', fullTitle)
  html = setTag(html, 'name', 'twitter:description', 'content', description)
  html = setTag(html, 'property', 'og:url', 'content', pageUrl)
  return setTag(html, 'rel', 'canonical', 'href', pageUrl)
}

/**
 * Fills in the site address (VITE_SITE_URL, default https://getvelora.co.ke) and the
 * structured data in index.html, and writes robots.txt and sitemap.xml for it at build time,
 * so changing domain is one setting.
 *
 * After the build it also writes one HTML file per public page (features.html, salon.html ...)
 * with that page's own title, description and canonical link, so Google, WhatsApp and Facebook
 * see the right "Velora Bookings" text without running JavaScript. Every other address
 * (booking links, dashboard, mistyped links) gets app.html, the same app with no canonical link
 * of its own, so the app shows the right page or its own Velora 404. vercel.json maps each public
 * page to its file and everything else to app.html; the build checks the two lists match.
 * 404.html is a copy of app.html, so even an address Vercel cannot route opens the app, never
 * Vercel's plain "404 NOT_FOUND" page. The pages themselves read the same list (src/lib/seo.ts).
 */
function checkVercelRewrites(root: string) {
  const vercel = JSON.parse(readFileSync(resolve(root, 'vercel.json'), 'utf8')) as {
    trailingSlash?: boolean
    redirects?: { source: string; destination: string; permanent?: boolean }[]
    rewrites: { source: string; destination: string }[]
  }
  // One address per page for Google: /features/ redirects to /features instead of serving a copy.
  if (vercel.trailingSlash !== false) throw new Error('vercel.json needs "trailingSlash": false')
  // Other spellings (/kinyozi, /mua ...) are real 308 redirects on the server, not a page that
  // redirects with JavaScript, so Google files them as redirects and indexes only the main link.
  for (const [alias, slug] of Object.entries(CATEGORY_ALIASES)) {
    const ok = vercel.redirects?.some((r) => r.source === `/${alias}` && r.destination === `/${slug}` && r.permanent)
    if (!ok) throw new Error(`vercel.json needs { "source": "/${alias}", "destination": "/${slug}", "permanent": true } in redirects`)
  }
  for (const path of PUBLIC_PAGES.filter((p) => p !== '/')) {
    const ok = vercel.rewrites.some((r) => r.source === path && r.destination === `${path}.html`)
    if (!ok) throw new Error(`vercel.json needs { "source": "${path}", "destination": "${path}.html" } before the app.html rewrite`)
  }
}

function siteUrl(url: string): Plugin {
  let outDir = 'dist'
  return {
    name: 'velora-site-url',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
      checkVercelRewrites(config.root)
    },
    transformIndexHtml: (html) =>
      html
        .replaceAll('__SITE_URL__', url)
        .replace('<!-- seo:json-ld -->', `<script type="application/ld+json">${JSON.stringify(siteJsonLd(url)).replaceAll('<', '\\u003c')}</script>`),
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: [
          'User-agent: *',
          'Allow: /',
          // Signed-in areas and personal links stay out of search results.
          'Disallow: /dashboard/',
          'Disallow: /businesses',
          'Disallow: /onboarding/',
          'Disallow: /billing',
          'Disallow: /admin',
          'Disallow: /brand-kit/',
          'Disallow: /support',
          'Disallow: /manage/',
          'Disallow: /team/',
          'Disallow: /reset-password',
          'Disallow: /email-preferences',
          'Disallow: /book/*/account',
          'Disallow: /book/*/reset-password',
          '',
          `Sitemap: ${url}/sitemap.xml`,
          '',
        ].join('\n'),
      })
      const today = new Date().toISOString().slice(0, 10)
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source:
          '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          PUBLIC_PAGES.map(
            (path) =>
              `  <url><loc>${url}${path === '/' ? '/' : path}</loc><lastmod>${today}</lastmod><priority>${path === '/' ? '1.0' : CATEGORY_PATHS.has(path) ? '0.8' : '0.6'}</priority></url>`
          ).join('\n') +
          '\n</urlset>\n',
      })
    },
    closeBundle() {
      const indexFile = resolve(outDir, 'index.html')
      if (!existsSync(indexFile)) return
      const shell = readFileSync(indexFile, 'utf8')
      for (const path of PUBLIC_PAGES) {
        const file = path === '/' ? 'index.html' : `${path.slice(1)}.html`
        writeFileSync(resolve(outDir, file), pageHtml(shell, url, path))
      }
      // The app shell for every other address: no canonical link or og:url pointing at the home page.
      const app = shell
        .replace(/\s*<link rel="canonical"[^>]*>/, '')
        .replace(/\s*<meta property="og:url"[^>]*>/, '')
      writeFileSync(resolve(outDir, 'app.html'), app)
      writeFileSync(resolve(outDir, '404.html'), app)
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const url = (env.VITE_SITE_URL || 'https://getvelora.co.ke').replace(/\/+$/, '')
  return {
    plugins: [react(), tailwindcss(), siteUrl(url)],
    define: { __APP_VERSION__: JSON.stringify(version) },
  }
})
