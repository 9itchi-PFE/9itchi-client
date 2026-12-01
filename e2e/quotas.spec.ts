import { expect, test, type Request } from '@playwright/test'
import { ADMIN, JOBS, RESUME, RESUME_ID, STUDENT, mockServices, signIn } from './services'

const withLine = {
    ...RESUME,
    content: {
        ...RESUME.content,
        experience: [{ company: 'Entreprise Gamma', title: 'Stage d’été', start: '2026', end: '2026', description: ['j’ai fait le portail en React'] }],
    },
}
const check = {
    passed: 23,
    total: 24,
    to_fix: 1,
    rules: [{ id: 'action_verbs', group: 'experience', status: 'fix', where: 'experience[0].description[0]', was: 'j’ai fait le portail en React' }],
}

test('the CV rewrite is asked on the button only, and a used month says so', async ({ page }) => {
    let asked = 0
    await mockServices(page, {
        [`GET /resume/resumes/${RESUME_ID}`]: withLine,
        [`POST /resume/resumes/${RESUME_ID}/ats-check`]: check,
        [`POST /resume/resumes/${RESUME_ID}/rewrite`]: () => {
            asked += 1
            return [402, { error: 'monthly limit of AI rewrites of your plan reached' }]
        },
    })
    await signIn(page, STUDENT)
    await page.goto(`/resumes/${RESUME_ID}/check`)
    await expect(page.getByText('j’ai fait le portail en React')).toBeVisible()
    await page.waitForTimeout(1000)
    expect(asked).toBe(0)
    await page.getByRole('button', { name: 'Proposer une version avec l’IA' }).click()
    await expect(page.getByText('Tu as utilisé les réécritures par l’IA de ce mois-ci.')).toBeVisible()
    expect(asked).toBe(1)
})

test('the CV rewrite proposes a line to use', async ({ page }) => {
    const seen = await mockServices(page, {
        [`GET /resume/resumes/${RESUME_ID}`]: withLine,
        [`POST /resume/resumes/${RESUME_ID}/ats-check`]: check,
        [`POST /resume/resumes/${RESUME_ID}/rewrite`]: {
            suggestions: ['Développé en React le portail des marchands.'],
            warnings: ['new_numbers', 'too_long'],
            limit: 1,
            used: 1,
        },
    })
    await signIn(page, STUDENT)
    await page.goto(`/resumes/${RESUME_ID}/check`)
    await page.getByRole('button', { name: 'Proposer une version avec l’IA' }).click()
    await expect(page.getByText('Développé en React le portail des marchands.')).toBeVisible()
    await expect(page.getByText('Vérifie les chiffres : la proposition contient un chiffre absent de ton texte')).toBeVisible()
    await expect(page.getByText('Proposition beaucoup plus longue que ton texte, raccourcis si besoin')).toBeVisible()
    expect(seen.find((r) => r.path.endsWith('/rewrite'))?.body).toEqual({
        section: 'bullet',
        text: 'j’ai fait le portail en React',
        language: 'fr',
        goal: 'verb',
    })
})

test('the CV check lists every line of a rule and fixes one without leaving the check', async ({ page }) => {
    const long = 'Développé ' + 'un portail '.repeat(20)
    const second = 'Mis en place ' + 'une API '.repeat(25)
    const lines = { ...RESUME, content: { ...withLine.content, experience: [{ ...withLine.content.experience[0], description: [long, second] }] } }
    const seen = await mockServices(page, {
        [`GET /resume/resumes/${RESUME_ID}`]: lines,
        [`PUT /resume/resumes/${RESUME_ID}`]: lines,
        [`POST /resume/resumes/${RESUME_ID}/versions`]: { id: 'v1' },
        [`POST /resume/resumes/${RESUME_ID}/ats-check`]: {
            passed: 23,
            total: 24,
            to_fix: 1,
            rules: [
                {
                    id: 'short_bullets',
                    group: 'experience',
                    status: 'fix',
                    where: 'experience[0].description[0]',
                    was: long.trim(),
                    findings: [
                        { where: 'experience[0].description[0]', was: long.trim() },
                        { where: 'experience[0].description[1]', was: second.trim() },
                    ],
                },
            ],
        },
        // The first proposal is still longer than two lines: it is never offered.
        [`POST /resume/resumes/${RESUME_ID}/rewrite`]: { suggestions: ['Développé ' + 'a'.repeat(200), 'Développé le portail des marchands.'], warnings: [] },
    })
    await signIn(page, STUDENT)
    await page.goto(`/resumes/${RESUME_ID}/check`)
    await expect(page.getByText('2 lignes', { exact: true })).toBeVisible()
    await expect(page.getByText(long.trim())).toBeVisible()
    await expect(page.getByText(second.trim())).toBeVisible()
    await page.getByRole('button', { name: 'Proposer une version avec l’IA' }).first().click()
    await expect(page.getByText('Développé le portail des marchands.')).toBeVisible()
    await page.getByRole('button', { name: 'Utiliser ceci' }).click()
    await expect(page.getByText('Corrigé dans ton CV')).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`/resumes/${RESUME_ID}/check$`))
    expect((seen.find((r) => r.path.endsWith('/rewrite'))?.body as { goal?: string }).goal).toBe('shorten')
    const put = seen.find((r) => r.method === 'PUT' && r.path.endsWith(`/resumes/${RESUME_ID}`))?.body as { content: typeof lines.content }
    expect(put.content.experience[0].description).toEqual(['Développé le portail des marchands.', second])
})

test('without an AI letter left, the apply screen offers to write it and points to the plans', async ({ page }) => {
    const offer = JOBS[0]
    await mockServices(page, {
        [`GET /job/jobs/${offer.id}`]: { ...offer, description: 'Un portail.', book: null, created_at: '', updated_at: '' },
        'POST /email/emails/draft': [402, { error: 'monthly limit of AI letters of your plan reached' }],
        'GET /email/gmail/status': { connected: false },
    })
    await signIn(page, STUDENT)
    await page.goto(`/jobs/${offer.id}/apply`)
    await expect(page.getByRole('heading', { name: 'Ta lettre par l’IA de ce mois-ci est utilisée' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Voir les abonnements' })).toHaveAttribute('href', '/settings/billing')
    await page.getByRole('link', { name: 'Voir les abonnements' }).click()
    await expect(page).toHaveURL(/\/settings\/billing$/)
    await page.goBack()
    await expect(page.getByRole('heading', { name: 'Ta lettre par l’IA de ce mois-ci est utilisée' })).toBeVisible()
    await page.getByRole('button', { name: 'L’écrire moi-même' }).click()
    await expect(page.getByRole('heading', { name: 'Ta lettre par l’IA de ce mois-ci est utilisée' })).toBeHidden()
})

test('the team sets the AI limits of each plan', async ({ page }) => {
    await mockServices(page, {
        'GET /payments/admin/plans': {
            items: [
                {
                    id: 'p-free',
                    name: 'Free',
                    price: 0,
                    duration_days: 36500,
                    active: true,
                    quotas: { ai_drafts_per_month: 1, ai_rewrites_per_month: 1, ai_matches_per_month: 3 },
                },
                { id: 'p-month', name: 'Mensuel', price: 35, duration_days: 30, active: true, quotas: {} },
            ],
        },
    })
    await signIn(page, ADMIN)
    await page.goto('/admin/plans')
    for (const label of ['Lettres écrites par l’IA, par mois', 'Réécritures du CV par l’IA, par mois', 'Analyses d’une offre par l’IA, par mois']) {
        await expect(page.getByRole('rowheader', { name: label })).toBeVisible()
    }
})

test('the CV check suggests every line of a rule within the plan, then applies them all at once', async ({ page }) => {
    const first = 'Développé ' + 'un portail '.repeat(20)
    const second = 'Mis en place ' + 'une API '.repeat(25)
    const third = 'Conçu ' + 'un tableau de bord '.repeat(12)
    const lines = { ...RESUME, content: { ...withLine.content, experience: [{ ...withLine.content.experience[0], description: [first, second, third] }] } }
    const seen = await mockServices(page, {
        [`GET /resume/resumes/${RESUME_ID}`]: lines,
        [`PUT /resume/resumes/${RESUME_ID}`]: lines,
        [`POST /resume/resumes/${RESUME_ID}/versions`]: { id: 'v1' },
        ['GET /resume/me/rewrites']: { limit: 10, used: 8 },
        [`POST /resume/resumes/${RESUME_ID}/ats-check`]: {
            passed: 23,
            total: 24,
            to_fix: 1,
            rules: [
                {
                    id: 'short_bullets',
                    group: 'experience',
                    status: 'fix',
                    findings: [first, second, third].map((was, i) => ({ where: `experience[0].description[${i}]`, was: was.trim() })),
                },
            ],
        },
        [`POST /resume/resumes/${RESUME_ID}/rewrite`]: { suggestions: ['Livré le portail des marchands.'], warnings: [], limit: 10, used: 10 },
    })
    await signIn(page, STUDENT)
    await page.goto(`/resumes/${RESUME_ID}/check`)
    await expect(page.getByText('IA : 8/10 utilisées ce mois · 2 restantes')).toBeVisible()
    await expect(page.getByText('seules les 2 premières lignes sont traitées')).toBeVisible()
    await page.getByRole('button', { name: 'Proposer pour les 2 lignes' }).click()
    await page.getByRole('button', { name: 'Appliquer les 2 corrections' }).click()
    await expect(page.getByText('2 lignes corrigées dans ton CV')).toBeVisible()
    expect(seen.filter((r) => r.path.endsWith('/rewrite'))).toHaveLength(2)
    const put = seen.find((r) => r.method === 'PUT' && r.path.endsWith(`/resumes/${RESUME_ID}`))?.body as { content: typeof lines.content }
    expect(put.content.experience[0].description).toEqual(['Livré le portail des marchands.', 'Livré le portail des marchands.', third])
})

test('suggest all asks at most five lines at a time, each in its own language', async ({ page }) => {
    const english = Array.from({ length: 6 }, (_, i) => `Developed service ${i} with Terraform for the platform`)
    const french = Array.from({ length: 6 }, (_, i) => `Développé le service ${i} avec Terraform pour la plateforme`)
    const all = [...english, ...french]
    const lines = { ...RESUME, content: { ...withLine.content, experience: [{ ...withLine.content.experience[0], description: all }] } }
    let now = 0
    let most = 0
    const seen = await mockServices(page, {
        [`GET /resume/resumes/${RESUME_ID}`]: lines,
        [`PUT /resume/resumes/${RESUME_ID}`]: lines,
        [`POST /resume/resumes/${RESUME_ID}/versions`]: { id: 'v1' },
        ['GET /resume/me/rewrites']: { limit: null, used: 0 },
        [`POST /resume/resumes/${RESUME_ID}/ats-check`]: {
            passed: 23,
            total: 24,
            to_fix: 1,
            rules: [{ id: 'action_verbs', group: 'experience', status: 'fix', findings: all.map((was, i) => ({ where: `experience[0].description[${i}]`, was })) }],
        },
        [`POST /resume/resumes/${RESUME_ID}/rewrite`]: async (req: Request) => {
            now++
            most = Math.max(most, now)
            await new Promise((r) => setTimeout(r, 300))
            now--
            const { text } = req.postDataJSON() as { text: string }
            return { suggestions: ['Built ' + text.split(' ').slice(1).join(' ')], warnings: [], limit: null, used: 0 }
        },
    })
    await signIn(page, STUDENT)
    await page.goto(`/resumes/${RESUME_ID}/check`)
    await page.getByRole('button', { name: 'Proposer pour les 12 lignes' }).click()
    await expect(page.getByRole('button', { name: 'Appliquer les 12 corrections' })).toBeEnabled({ timeout: 15_000 })
    expect(most).toBeLessThanOrEqual(5)
    expect(most).toBeGreaterThan(1)
    const asked = seen.filter((r) => r.path.endsWith('/rewrite')).map((r) => r.body as { text: string; language: string })
    expect(asked).toHaveLength(12)
    for (const a of asked) expect(a.language).toBe(a.text.startsWith('Développé') ? 'fr' : 'en')
})
