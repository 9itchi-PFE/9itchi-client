import { expect, test } from '@playwright/test'
import { mockServices } from './services'

// What search engines read: robots.txt, the sitemap and a shared offer's metadata, all built by the Next server
// when it runs (never with the localhost address of a build).
const OFFER = '0e2e0000-0000-4000-8000-0000000005e0'

test('robots.txt and the sitemap point to the address the server runs with, and list the open offers', async ({ request, baseURL }) => {
    const robots = await (await request.get('/robots.txt')).text()
    expect(robots).toContain(`Sitemap: ${baseURL}/sitemap.xml`)
    expect(robots).toContain('Disallow: /api/')
    expect(robots).not.toContain('Disallow: /auth/')
    expect(robots).not.toContain('Host:')

    // The pages robots.txt leaves open but that must stay out of the results say so themselves.
    expect((await request.get('/auth/signin')).headers()['x-robots-tag']).toBe('noindex')
    expect((await request.get('/jobs', { maxRedirects: 0 })).headers()['x-robots-tag']).toBe('noindex')
    expect((await request.get('/robots.txt')).headers()['x-robots-tag']).toBeUndefined()

    const sitemap = await (await request.get('/sitemap.xml')).text()
    expect(sitemap).toContain(`<loc>${baseURL}/</loc>`)
    expect(sitemap).toContain(`<loc>${baseURL}/offres/${OFFER}</loc>`)
    expect(sitemap).toContain('<lastmod>2026-11-20T09:00:00Z</lastmod>')
    expect(sitemap).toContain(`<loc>${baseURL}/offres</loc>`)
    expect(sitemap).toContain(`<loc>${baseURL}/offres/ville/sousse</loc>`)
    expect(sitemap).toContain(`<loc>${baseURL}/offres/entreprise/societe-exemple</loc>`)
})

test('a shared offer has its own title, description, canonical link and JobPosting data', async ({ page }) => {
    // The same invented offer mock-account.mjs gives the server, for the page the browser draws.
    await mockServices(page, {
        [`GET /job/public/jobs/${OFFER}`]: {
            id: OFFER,
            title: 'Plateforme de réservation',
            company: 'Société Exemple',
            location: 'Sousse',
            contract_type: 'pfe',
            source: 'lever',
            description: 'Concevoir une plateforme de réservation en ligne avec une équipe produit de six personnes.',
            stipend_tnd: 700,
            duration_months: 6,
            work_mode: 'on_site',
            closes_on: '2027-03-31',
            starts_on: null,
            skills: ['React'],
            pair_ok: false,
            easy_apply: true,
            topic: null,
            book_company: '',
            book_title: '',
            closed: false,
        },
        'GET /payments/plans': { items: [] },
    })
    await page.goto(`/offres/${OFFER}`)
    await expect(page).toHaveTitle(/Plateforme de réservation · Stage PFE Société Exemple, Sousse/)
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /^Concevoir une plateforme de réservation/)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`/offres/${OFFER}$`))
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0)

    const all = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? '[]') as { '@type': string }[]
    expect(all.map((d) => d['@type'])).toEqual(['BreadcrumbList', 'JobPosting'])
    const data = all[1]
    expect(data).toMatchObject({
        '@type': 'JobPosting',
        title: 'Plateforme de réservation',
        datePosted: '2026-11-20',
        employmentType: 'INTERN',
        hiringOrganization: { name: 'Société Exemple' },
        jobLocation: { address: { addressLocality: 'Sousse', addressCountry: 'TN' } },
    })
})

test('an unknown offer is kept out of search engines', async ({ page }) => {
    await mockServices(page, { 'GET /job/public/jobs/0e2e0000-0000-4000-8000-0000000000ff': [404, { error: 'job not found' }] })
    await page.goto('/offres/0e2e0000-0000-4000-8000-0000000000ff')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0)
})

test('the home page says who runs the site', async ({ page }) => {
    await mockServices(page)
    await page.goto('/')
    const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? '[]')
    expect(data[0]).toMatchObject({ '@type': 'Organization', name: '9itchi PFE' })
    expect(data[1]).toMatchObject({ '@type': 'WebSite' })
    // The search title names the season and the description the open offers (the mock board has 21).
    await expect(page).toHaveTitle(/^9itchi PFE · Stage PFE Tunisie 20\d\d et PFE books$/)
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /^21 offres de stage PFE ouvertes en Tunisie/)
})

test('the how-it-works and legal pages carry the site name once, with their own canonical address', async ({ page }) => {
    await mockServices(page)
    for (const [path, title] of [
        ['/comment-ca-marche', 'Comment ça marche'],
        ['/privacy-policy', 'Privacy Policy'],
        ['/terms-conditions', 'Terms and Conditions'],
        ['/cookies', 'Cookie Policy'],
    ]) {
        await page.goto(path)
        await expect(page).toHaveTitle(`${title} · 9itchi PFE`)
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`${path}$`))
    }
})

test('the list of every open offer is drawn on the server, page by page, with links to cities and companies', async ({ page, request }) => {
    const html = await (await request.get('/offres')).text()
    expect(html).toContain('Plateforme de réservation')
    expect(html).toContain(`href="/offres/${OFFER}"`)
    expect(html).toContain('href="/offres/ville/sousse"')
    expect(html).toContain('href="/offres/entreprise/societe-exemple"')

    await mockServices(page)
    await page.goto('/offres')
    await expect(page).toHaveTitle(/^Stage PFE Tunisie 20\d\d : 21 offres ouvertes/)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/offres$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Offres de stage PFE en Tunisie' })).toBeVisible()
    await expect(page.getByText('21 offres de stage PFE ouvertes', { exact: false })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Page 1 sur 2' })).toBeVisible()
    const list = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? '[]')
    expect(list[1]).toMatchObject({ '@type': 'ItemList', numberOfItems: 21 })

    await page.getByRole('link', { name: 'Page suivante' }).click()
    await expect(page).toHaveURL(/\/offres\?page=2$/)
    await expect(page).toHaveTitle(/page 2/)
    await expect(page.getByRole('link', { name: 'Sujet fictif 20' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Page précédente' })).toBeVisible()

    // A filter narrows the list: the page is not indexed and points to the whole list.
    await page.getByRole('link', { name: 'Rémunérés' }).click()
    await expect(page).toHaveURL(/\/offres\?paid=1$/)
    await expect(page.getByRole('link', { name: 'Rémunérés' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/offres$/)
})

test('a city and a company each have their own indexed page, and an unknown one is a 404', async ({ page, request }) => {
    await mockServices(page)
    await page.goto('/offres/ville/sousse')
    await expect(page).toHaveTitle(/^Stage PFE à Sousse 20\d\d : 1 offre ·/)
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /^1 stage PFE ouvert à Sousse : Atelier Fictif/)
    await expect(page.getByRole('link', { name: 'Plateforme de réservation' })).toHaveAttribute('href', `/offres/${OFFER}`)
    await expect(page.getByRole('img', { name: 'Sousse sur la carte de la Tunisie' })).toBeAttached()
    await expect(page.getByRole('heading', { name: 'Qui recrute à Sousse' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Atelier Fictif/ })).toHaveAttribute('href', '/offres/entreprise/atelier-fictif')

    await page.goto('/offres/entreprise/societe-exemple')
    await expect(page.getByRole('heading', { level: 1, name: 'Stage PFE chez Société Exemple' })).toBeVisible()
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/offres\/entreprise\/societe-exemple$/)
    await expect(page.getByRole('heading', { name: 'Le sujet, tel que Société Exemple l’a écrit' })).toBeVisible()
    await expect(page.getByText('Candidatures jusqu’au 31 mars 2027')).toBeVisible()

    expect((await request.get('/offres/ville/nulle-part')).status()).toBe(404)
})

test('a shared offer leads to the other offers of its company and its city', async ({ page }) => {
    await mockServices(page, {
        [`GET /job/public/jobs/${OFFER}`]: {
            id: OFFER,
            title: 'Plateforme de réservation',
            company: 'Société Exemple',
            location: 'Sousse, Tunisie',
            contract_type: 'pfe',
            source: 'lever',
            description: 'Sujet.',
            stipend_tnd: null,
            duration_months: null,
            work_mode: null,
            closes_on: null,
            starts_on: null,
            skills: [],
            pair_ok: false,
            easy_apply: false,
            topic: null,
            book_company: '',
            book_title: '',
            closed: false,
        },
        'GET /payments/plans': { items: [] },
    })
    await page.goto(`/offres/${OFFER}`)
    await expect(page.getByRole('link', { name: 'Tous les sujets chez Société Exemple' })).toHaveAttribute('href', '/offres/entreprise/societe-exemple')
    await expect(page.getByRole('link', { name: 'Plus d’offres à Sousse' })).toHaveAttribute('href', '/offres/ville/sousse')
})

test('the cities page maps the offers and links every city', async ({ page, request }) => {
    const html = await (await request.get('/offres/villes')).text()
    expect(html).toContain('href="/offres/ville/sousse"')
    expect(html).toContain('href="/offres/ville/teletravail"')

    await mockServices(page)
    await page.goto('/offres/villes')
    await expect(page).toHaveTitle(/^Stages PFE par ville/)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/offres\/villes$/)
    await expect(page.getByRole('img', { name: 'Carte de la Tunisie : nombre d’offres PFE par gouvernorat' })).toBeVisible()

    // Hovering a bubble shows its card; hovering away hides it; focusing its row lights it too.
    await page.locator('[data-place="sousse"]').hover()
    await expect(page.getByRole('status').filter({ hasText: '100 % des offres de Tunisie' })).toBeVisible()
    await page.getByRole('heading', { name: 'La carte des offres en Tunisie' }).hover()
    await expect(page.getByRole('status').filter({ hasText: '100 % des offres de Tunisie' })).toBeHidden()
    await page.locator('a[href="/offres/ville/sousse"]').filter({ hasText: /^01/ }).focus()
    await expect(page.getByRole('status').filter({ hasText: '1 offre ouverte' })).toBeVisible()
    await page.getByPlaceholder('Chercher un gouvernorat').fill('sfa')
    await expect(page.getByText('Aucun gouvernorat de ce nom n’a d’offre ouverte.')).toBeVisible()
})

test('the companies page lists every company, those with a PFE book first', async ({ page, request }) => {
    const html = await (await request.get('/offres/entreprises')).text()
    expect(html).toContain('href="/offres/entreprise/atelier-fictif"')
    expect(html).toContain('href="/offres/entreprise/societe-exemple"')

    await mockServices(page)
    await page.goto('/offres/entreprises')
    await expect(page).toHaveTitle(/^PFE books 20\d\d : les entreprises qui recrutent en PFE · 9itchi PFE$/)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/offres\/entreprises$/)
    await page.getByRole('button', { name: 'Avec un PFE book' }).click()
    await expect(page.getByRole('link', { name: /Atelier Fictif/ })).toBeHidden()
    await expect(page.getByRole('link', { name: /Société Exemple/ }).first()).toBeVisible()
})
