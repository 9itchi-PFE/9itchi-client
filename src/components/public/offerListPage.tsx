import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { auth } from '@/auth'
import { breadcrumbs, getPublicOffers, ldJson } from '@/lib/publicJob'
import { firstNames, placeOf, seasonYear } from './listSeo'
import { siteUrl } from '@/lib/site'
import type { PublicFilters, PublicOffers } from '@/types/job'
import { basePath, filtered, filtersOf, type ListKind, pageOf, pagePath, query, type SearchParams } from './listPaths'
import OfferList from './OfferList'

// What the three public list routes share: the address params read, job-api asked, the metadata and the
// structured data (an ItemList of the offers, a BreadcrumbList), the page drawn by OfferList.

type Filter = { city?: string; company?: string }
export type ListProps = { params?: Promise<{ slug: string }>; searchParams: Promise<SearchParams> }

async function load(filter: (slug: string) => Filter, props: ListProps) {
    const slug = props.params ? (await props.params).slug : ''
    const sp = await props.searchParams
    const page = pageOf(Array.isArray(sp.page) ? sp.page[0] : sp.page)
    const filters = filtersOf(sp)
    const data = await getPublicOffers({ ...(slug ? filter(slug) : {}), page, ...filters })
    if (data === 'missing') notFound()
    return { slug, page, filters, data }
}

function kindOf(slug: string, f: Filter, data: PublicOffers | null): ListKind | null {
    if (!slug) return { kind: 'all' }
    const facet = f.city ? data?.city : data?.company
    if (!facet) return null
    return f.city ? { kind: 'city', facet } : { kind: 'company', facet }
}

// listPage builds the metadata and the page of one public list route (all offers when filter is null);
// view draws the page (OfferList unless the city or company page has its own).
export function listPage(
    filter: ((slug: string) => Filter) | null,
    View: (p: { list: ListKind; data: PublicOffers | null; filters: PublicFilters }) => Promise<React.JSX.Element> = OfferList,
) {
    const pick = filter ?? (() => ({}))

    async function generateMetadata(props: ListProps): Promise<Metadata> {
        const t = await getTranslations('public.list')
        const { slug, page, filters, data } = await load(pick, props)
        const list = kindOf(slug, pick(slug), data)
        if (!data || !list) return { title: t('allTitle'), robots: { index: false } }
        // What searchers type: the season's year, the number of offers, « PFE book » for a company that has one, and
        // the names that are on the page (its companies for a city, its skills for a company).
        const count = data.total
        const year = seasonYear()
        let title = t('seo.allTitle', { count, year })
        let description = t('seo.allDescription', { count, year })
        if (list.kind === 'city') {
            const place = placeOf(list.facet.slug)
            title = t('seo.cityTitle', { count, year, place, city: list.facet.name })
            description = t('seo.cityDescription', { count, place, city: list.facet.name, names: firstNames(data.top_companies) })
        } else if (list.kind === 'company') {
            const kind = list.facet.books ? 'book' : 'company'
            title = t(`seo.${kind}Title`, { count, year, company: list.facet.name })
            description = t(`seo.${kind}Description`, { count, year, company: list.facet.name, skills: firstNames(data.skills) })
        }
        if (page > 1) title = `${title} · ${t('pageSuffix', { page })}`
        // A search or a filter narrows a list already indexed: such a page points to the list and is not indexed.
        const narrowed = filtered(filters)
        const url = narrowed ? basePath(list) : pagePath(list, page)
        return {
            title,
            description,
            alternates: { canonical: url },
            // A list with nothing open is not worth a search result; its links are still followed.
            robots: count === 0 || narrowed ? { index: false, follow: true } : undefined,
            openGraph: { type: 'website', title, description, url },
            twitter: { card: 'summary', title, description },
        }
    }

    async function Page(props: ListProps) {
        const session = await auth()
        if (session && !session.error && session.user?.role !== 'admin') redirect('/jobs')
        const sp = await props.searchParams
        // The city picked in the search form of the list of all offers has its own page.
        const ville = typeof sp.ville === 'string' ? sp.ville : ''
        if (!filter && /^[a-z0-9-]{1,100}$/.test(ville)) redirect(`/offres/ville/${ville}${query(filtersOf(sp))}`)
        const { slug, filters, data } = await load(pick, props)
        const list = kindOf(slug, pick(slug), data) ?? { kind: 'all' as const }
        const t = await getTranslations('public.list')
        const base = siteUrl()
        const crumbs = [
            { name: t('home'), url: `${base}/` },
            { name: t('offers'), url: `${base}/offres` },
            ...(list.kind === 'all' ? [] : [{ name: list.facet.name, url: `${base}${basePath(list)}` }]),
        ]
        const structured = [
            breadcrumbs(crumbs),
            ...(data && data.items.length
                ? [
                      {
                          '@context': 'https://schema.org',
                          '@type': 'ItemList',
                          numberOfItems: data.total,
                          itemListElement: data.items.map((o, i) => ({
                              '@type': 'ListItem',
                              position: (data.page - 1) * data.page_size + i + 1,
                              url: `${base}/offres/${o.id}`,
                              name: o.title,
                          })),
                      },
                  ]
                : []),
        ]
        return (
            <>
                <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(structured) }} />
                <View list={list} data={data} filters={filters} />
            </>
        )
    }

    return { generateMetadata, Page }
}
