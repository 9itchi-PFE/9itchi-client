import { expect, test } from '@playwright/test'
import { JOBS, RESUME_ID, STUDENT, mockServices, signIn } from './services'

// The Free plan closes every section but the offers (app_<section> = 0 in its quotas): the student still sees them,
// only their actions are locked.
const closed = { app_resumes: 0, app_books: 0, app_applications: 0, app_outreach: 0, app_alerts: 0, ai_matches_per_month: 0, ai_scores_per_day: 0 }
const FREE = { id: 'p-free', name: 'Free', price: 0, duration_days: 36500, active: true, quotas: { free_applications: 3, ...closed } }
const free = { 'GET /payments/subscriptions/me': { subscription: null, plan: FREE, is_free: true } }

test('a free student sees every section', async ({ page }) => {
    await mockServices(page, free)
    await signIn(page, STUDENT)
    await page.goto('/jobs')
    const nav = page.getByRole('navigation', { name: 'Navigation principale' }).first()
    // The nav carries no lock: the student finds out on the action.
    for (const name of ['Offres', 'Mon CV', 'Candidatures', 'Radar recruteurs', 'Email depuis un lien'])
        await expect(nav.getByRole('link', { name })).toBeVisible()

    await page.goto('/applications')
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await expect(page.getByText('Cette partie fait partie de l’abonnement')).toHaveCount(0)
})

test('the flame of the header opens the week and the rule, and a missing route hides it', async ({ page }) => {
    await mockServices(page, free)
    await signIn(page, STUDENT)
    await page.goto('/jobs')
    const flame = page.getByRole('button', { name: /^Flamme : 3 jours/ })
    await expect(flame).toBeVisible()
    await flame.click()
    const dialog = page.getByRole('dialog', { name: 'Ta flamme' })
    await expect(dialog).toContainText('4/4 jours cette semaine')
    await expect(dialog).toContainText('Un jour compte quand tu ouvres 2 pages et que tu fais 5 actions.')
    await expect(dialog.getByRole('listitem')).toHaveCount(7)
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)

    await mockServices(page, { ...free, 'GET /account/users/me/streak': [404, { error: 'not found' }] })
    await page.goto('/jobs')
    await expect(page.getByRole('link', { name: 'Offres' }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: /^Flamme/ })).toHaveCount(0)
})

test('a free student reads the first topics of a book, the rest is blurred behind the lock with its count', async ({ page }) => {
    const BOOK_ID = '0e2e0000-0000-4000-8000-0000000000b1'
    const jobs = Array.from({ length: 8 }, (_, i) => ({ ...JOBS[0], id: `0e2e0000-0000-4000-8000-00000000c0${i}`, title: `Sujet numéro ${i + 1}`, book_id: BOOK_ID }))
    await mockServices(page, {
        ...free,
        [`GET /job/books/${BOOK_ID}`]: {
            id: BOOK_ID,
            company: 'Entreprise Alpha',
            sector: 'Informatique',
            city: 'Sfax',
            title: 'Book PFE 2027',
            summary: '',
            year: 2027,
            published_on: '2026-10-01',
            pdf_url: null,
            pages: 12,
            open_jobs: 8,
            for_you: 0,
            created_at: '2026-10-01T09:00:00Z',
            has_pdf: false,
            jobs,
        },
    })
    await signIn(page, STUDENT)
    await page.goto(`/books/${BOOK_ID}`)
    for (const n of [1, 2, 3]) await expect(page.getByRole('button', { name: new RegExp(`Sujet numéro ${n}\\b`) })).toBeVisible()
    await expect(page.getByRole('button', { name: /Sujet numéro 4\b/ })).toHaveCount(0)
    const note = page.getByRole('note').filter({ hasText: '5 autres sujets' })
    await expect(note).toBeVisible()
    await note.getByRole('button', { name: 'Voir tous les sujets' }).click()
    await expect(page.getByRole('dialog').getByText('Vois tous les sujets de cette entreprise')).toBeVisible()
})

test('a locked action opens the subscription offer', async ({ page }) => {
    await mockServices(page, free)
    await signIn(page, STUDENT)
    await page.goto('/outreach')
    await page.getByRole('button', { name: 'Lancer la recherche' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText('Cette action fait partie de l’abonnement')).toBeVisible()
    await expect(dialog.getByRole('link', { name: 'Voir les offres' })).toHaveAttribute('href', '/settings/billing')
})

// Free may import one CV (the resumes quota) to see it: the sign-up upload step is shown, its upload left open.
test('a free student can import a CV during sign-up', async ({ page }) => {
    await mockServices(page, free)
    await signIn(page, STUDENT)
    await page.goto('/resumes/upload')
    await expect(page.getByRole('button', { name: /Importe le CV que tu as déjà/ })).toBeEnabled()
    expect(new URL(page.url()).pathname).toBe('/resumes/upload')
})

test('the imported CV is shown, its actions locked', async ({ page }) => {
    await mockServices(page, free)
    await signIn(page, STUDENT)
    await page.goto(`/resumes/${RESUME_ID}`)
    const download = page.getByRole('button', { name: /Télécharger/ })
    await download.first().click()
    await expect(page.getByRole('dialog').getByText('Télécharge ton CV sans le tampon 9itchi')).toBeVisible()
})