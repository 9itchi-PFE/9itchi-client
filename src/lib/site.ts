import { publicPrefixes, publicRoutes } from '@/configs/routes.config'

// The public address of the site, without a trailing slash: robots.txt, the sitemap, canonical links and what
// shared previews show are built from it.
const PRODUCTION_URL = 'https://9itchi-pfe.com'

// siteUrl is read when the server runs (NEXTAUTH_URL of the container), never frozen at build time: an image built
// without the variable once served robots.txt and sitemap.xml pointing to localhost. A production server without the
// variable falls back on the real domain.
export function siteUrl(): string {
    const set = process.env.NEXTAUTH_URL?.trim()
    const url = set || (process.env.NODE_ENV === 'production' ? PRODUCTION_URL : 'http://localhost:3000')
    return url.replace(/\/+$/, '')
}

// indexable tells whether search engines may list a page: the public pages only, never the sign-in pages nor what
// sits behind sign-in. The others answer with X-Robots-Tag: noindex (middleware), which Google can only read if
// robots.txt lets it crawl them: a path closed there and linked from a public page stays listed as a bare URL.
export function indexable(path: string): boolean {
    if (path === '/auth' || path.startsWith('/auth/')) return false
    return path in publicRoutes || publicPrefixes.some((p) => path.startsWith(p))
}
