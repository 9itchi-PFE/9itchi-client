import { expect, test } from '@playwright/test'
import { JOBS, STUDENT, mockServices, signIn } from './services'

const OFFER = JOBS[0].id
const PUBLIC = {
    id: OFFER,
    title: 'Portail web des marchands',
    company: 'Entreprise Alpha',
    location: 'Sfax',
    contract_type: 'internship',
    source: 'tanitjobs',
    description: 'Un portail pour suivre les ventes des marchands.',
    stipend_tnd: 800,
    duration_months: 6,
    work_mode: 'hybrid',
    closes_on: '2099-12-01',
    starts_on: '2027-02-01',
    skills: ['React', 'Go'],
    pair_ok: false,
    easy_apply: true,
    topic: null,
    book_company: '',
    book_title: '',
    closed: false,
}
const PLANS = {
    items: [
        { id: 'p-free', name: 'Free', price: 0, duration_days: 36500, quotas: { free_applications: 4 }, active: true },
        { id: 'p-month', name: 'Abonnement étudiant', price: 35, regular_price: 50, duration_days: 30, quotas: {}, active: true },
    ],
}

test('the home page says what 9itchi does and the board in numbers, without the prices, which students find on how it works', async ({ page }) => {
    await mockServices(page, { 'GET /payments/plans': PLANS })
    await page.goto('/')
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByRole('heading', { name: /Trouve ton PFE/ })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Questions', exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Comment ça marche' })).toHaveCount(0)
    // The board the mock job-api serves: 21 open offers.
    await expect(page.getByRole('list', { name: 'Le site en chiffres' }).getByText('21 offres PFE ouvertes')).toBeVisible()
    await expect(page.getByText(/35 DT/)).toHaveCount(0)
    // The way into the board: the cities and the PFE books the mock job-api serves, each a link to its page.
    const explore = page.locator('section[aria-labelledby="explore-h"]')
    await expect(explore.getByRole('link', { name: /Sousse/ })).toHaveAttribute('href', '/offres/ville/sousse')
    await expect(explore.getByRole('link', { name: /Télétravail · 20/ })).toHaveAttribute('href', '/offres/ville/teletravail')
    await expect(explore.getByRole('link', { name: /Société Exemple/ })).toHaveAttribute('href', '/offres/entreprise/societe-exemple')
    await expect(explore.getByRole('link', { name: /Toutes les entreprises/ })).toHaveAttribute('href', '/offres/entreprises')
    // The free applications the admin set still answer the first question.
    await page.getByText('Est-ce que je peux postuler sans payer ?').click()
    await expect(page.getByText(/Oui, 4 fois, avec le CV que tu as importé/)).toBeVisible()
    await page.getByRole('link', { name: 'Créer mon compte' }).first().click()
    await expect(page).toHaveURL(/\/auth\/signup$/)
})

test('a signed-in student going to the home page lands on the offers', async ({ page }) => {
    await mockServices(page)
    await signIn(page, STUDENT)
    await page.goto('/')
    await expect(page).toHaveURL(/\/jobs$/)
})

test('a shared offer opens without an account and leads back to it after signing in', async ({ page }) => {
    await mockServices(page, { [`GET /job/public/jobs/${OFFER}`]: PUBLIC, 'GET /payments/plans': PLANS })
    await page.goto(`/offres/${OFFER}`)
    await expect(page.getByRole('heading', { name: 'Portail web des marchands' })).toBeVisible()
    await expect(page.getByText('800 DT / mois')).toBeVisible()
    await expect(page.getByText('Offre publiée sur Tanitjobs. On cite toujours la source.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Postule à ce sujet depuis ton Gmail' })).toBeVisible()
    await expect(page.getByText('4 candidatures offertes')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Continuer avec Google' }).first()).toHaveAttribute('href', /\/auth\/google/)
    await expect(page.getByRole('link', { name: 'Plutôt avec un email' })).toHaveAttribute('href', '/auth/signup')

    await page.getByRole('link', { name: 'Déjà un compte ? Se connecter' }).click()
    await expect(page).toHaveURL(/\/auth\/signin\?callbackUrl=/)
    await page.getByLabel('Email').fill(STUDENT.email)
    await page.getByLabel('Mot de passe').fill(STUDENT.password)
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(new RegExp(`/jobs/${OFFER}$`), { timeout: 45_000 })
})

test('a closed or unknown shared offer says so', async ({ page }) => {
    await mockServices(page, {
        [`GET /job/public/jobs/${OFFER}`]: { ...PUBLIC, closed: true },
        'GET /job/public/jobs/0e2e0000-0000-4000-8000-0000000000ff': [404, { error: 'job not found' }],
    })
    await page.goto(`/offres/${OFFER}`)
    await expect(page.getByText('Offre fermée')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Cette offre est fermée' })).toBeVisible()

    await page.goto('/offres/0e2e0000-0000-4000-8000-0000000000ff')
    await expect(page.getByRole('heading', { name: 'Cette offre n’existe pas ou n’est plus en ligne' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Découvrir 9itchi PFE' })).toHaveAttribute('href', '/')
})

test('a signed-in student opening a shared link sees the offer inside 9itchi, and can copy the link', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await mockServices(page)
    await signIn(page, STUDENT)
    await page.goto(`/offres/${OFFER}`)
    await expect(page).toHaveURL(new RegExp(`/jobs/${OFFER}$`))
    await page.getByRole('button', { name: 'Copier le lien' }).first().click()
    await expect(page.getByText('Lien de l’offre copié : tu peux le partager')).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(new RegExp(`/offres/${OFFER}$`))
})

test('how it works opens to everyone, with the four steps and the questions', async ({ page }) => {
    await mockServices(page, { 'GET /payments/plans': PLANS })
    await page.goto('/comment-ca-marche')
    await expect(page).toHaveTitle(/^Comment ça marche/)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/comment-ca-marche$/)
    for (const step of ['Crée ton compte et importe ton CV', 'Dis ce que tu cherches', 'Postule en un clic', 'Suis tes candidatures'])
        await expect(page.getByRole('heading', { name: step })).toBeVisible()
    await expect(page.getByText('Est-ce que 9itchi envoie des candidatures sans moi ?')).toBeVisible()
    await expect(page.getByText('Abonnement · à partir de 35 DT')).toBeVisible()
    await expect(page.getByText('4 candidatures envoyées avec ton CV tel quel')).toBeVisible()
    await page.getByText('Puis-je postuler sans abonnement ?').click()
    await expect(page.getByText(/tes 4 premières candidatures avec ton CV/)).toBeVisible()
})

test('when the Free plan sends no application, how it works says so with the price', async ({ page }) => {
    const none = { items: [{ ...PLANS.items[0], quotas: { free_applications: 0 } }, PLANS.items[1]] }
    await mockServices(page, { 'GET /payments/plans': none })
    await page.goto('/comment-ca-marche')
    await page.getByText('Puis-je postuler sans abonnement ?').click()
    await expect(page.getByText(/il faut l’abonnement, à partir de 35 DT/)).toBeVisible()
    await expect(page.getByText(/candidatures envoyées avec ton CV tel quel/)).toHaveCount(0)
})
