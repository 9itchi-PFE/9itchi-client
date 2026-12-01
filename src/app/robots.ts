import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site'

// Read at each request, so the address is the one the server runs with (see siteUrl).
export const dynamic = 'force-dynamic'

// robots.txt: search engines may crawl every page and only /api/ is closed. The sign-in pages and what sits behind
// sign-in are kept out of the results by X-Robots-Tag: noindex (middleware, indexable in lib/site.ts): Google must
// crawl a page to read it, so closing them here left them "indexed though blocked by robots.txt".
export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: '*',
            // Company logos are read by Google for the offers' structured data, though the rest of /api/ is closed.
            allow: ['/', '/api/proxy/job/public/logos/'],
            disallow: ['/api/'],
        },
        sitemap: `${siteUrl()}/sitemap.xml`,
    }
}
