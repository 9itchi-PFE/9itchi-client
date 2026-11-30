import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site'

// Read at each request, so the address is the one the server runs with (see siteUrl).
export const dynamic = 'force-dynamic'

// robots.txt: search engines read the public pages (home, shared offers, legal pages) and nothing behind sign-in.
export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: '*',
            // Company logos are read by Google for the offers' structured data, though the rest of /api/ is closed.
            allow: ['/', '/offres', '/privacy-policy', '/terms-conditions', '/cookies', '/api/proxy/job/public/logos/'],
            disallow: [
                '/api/',
                '/auth/',
                '/admin',
                '/jobs',
                '/books',
                '/resumes',
                '/applications',
                '/emails',
                '/outreach',
                '/notifications',
                '/settings',
                '/support',
            ],
        },
        sitemap: `${siteUrl()}/sitemap.xml`,
    }
}
