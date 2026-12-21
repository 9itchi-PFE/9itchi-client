import { expect, test, type Request } from '@playwright/test'
import { ADMIN, mockServices, signIn } from './services'

const templates = [
    { id: '0e2e0000-0000-4000-8000-0000000000d1', name: 'Classic', layout: 'classic', preview_url: '', active: true, resumes: 12 },
    { id: '0e2e0000-0000-4000-8000-0000000000d2', name: 'Modern', layout: 'modern', preview_url: '', active: true, resumes: 3 },
    { id: '0e2e0000-0000-4000-8000-0000000000d3', name: 'Compact', layout: 'compact', preview_url: '', active: false, resumes: 0 },
]

test('the team withdraws a template after confirming, and the last published one stays', async ({ page }) => {
    const seen = await mockServices(page, {
        'GET /resume/admin/templates': { items: templates },
        [`PUT /resume/admin/templates/${templates[0].id}`]: { ...templates[0], active: false },
    })
    await signIn(page, ADMIN)
    await expect(page).toHaveURL(/\/admin$/)
    await page.getByRole('link', { name: 'Modèles CV' }).click()
    await expect(page.getByRole('heading', { name: 'Modèles de CV' })).toBeVisible()
    await expect(page.getByText('12 CV')).toBeVisible()

    page.once('dialog', (d) => {
        expect(d.message()).toContain('Les 12 CV qui l’utilisent le gardent')
        void d.accept()
    })
    await page.getByRole('listitem').filter({ hasText: 'Classique' }).getByRole('button', { name: 'Retirer' }).click()
    await expect(page.getByText('Classique retiré des choix')).toBeVisible()
    expect(seen.find((r) => r.method === 'PUT')?.body).toEqual({ active: false })
})

test('with one template published, it cannot be withdrawn', async ({ page }) => {
    await mockServices(page, {
        'GET /resume/admin/templates': { items: [templates[0], { ...templates[1], active: false }, templates[2]] },
    })
    await signIn(page, ADMIN)
    await page.goto('/admin/templates')
    const classic = page.getByRole('listitem').filter({ hasText: 'Classique' })
    await expect(classic.getByRole('button', { name: 'Retirer' })).toBeDisabled()
    await expect(classic.getByText('Dernier modèle publié : il en faut toujours un.')).toBeVisible()
})

test('the team adds, renames and removes a school', async ({ page }) => {
    const seen = await mockServices(page, {
        'POST /account/admin/schools': (req: Request) => req.postDataJSON(),
        'PUT /account/admin/schools/ENSI': (req: Request) => ({ code: 'ENSI', ...req.postDataJSON() }),
        'DELETE /account/admin/schools/ENIS': {},
    })
    await signIn(page, ADMIN)
    await page.getByRole('link', { name: 'Écoles' }).click()
    await expect(page.getByRole('heading', { name: 'Écoles', level: 1 })).toBeVisible()
    await expect(page.getByText('3 écoles')).toBeVisible()
    await expect(page.getByText('ENET’Com — École Nationale d’Électronique et des Télécommunications de Sfax')).toBeVisible()

    await page.getByRole('button', { name: 'Ajouter une école' }).click()
    await page.getByLabel('Code').fill('bad code')
    await page.getByLabel('Nom en français').fill('Nouvelle école')
    await page.getByLabel('Nom en anglais').fill('New school')
    await page.getByLabel('Nom en arabe').fill('مدرسة جديدة')
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page.getByText('Le code doit faire 2 à 20 caractères')).toBeVisible()
    expect(seen.filter((r) => r.method === 'POST')).toHaveLength(0)
    await page.getByLabel('Code').fill('nouv-1')
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page.getByText('École enregistrée')).toBeVisible()
    expect(seen.find((r) => r.method === 'POST')?.body).toEqual({ code: 'NOUV-1', name_fr: 'Nouvelle école', name_en: 'New school', name_ar: 'مدرسة جديدة' })

    await page.getByRole('button', { name: 'Modifier ENSI' }).click()
    await expect(page.getByLabel('Code')).toHaveAttribute('readonly', '')
    await page.getByLabel('Nom en anglais').fill('National School of Computer Sciences')
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page.getByText('École enregistrée')).toBeVisible()
    expect(seen.find((r) => r.method === 'PUT')?.body).toMatchObject({ name_en: 'National School of Computer Sciences' })

    await page.getByRole('button', { name: 'Retirer ENIS' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Retirer' }).click()
    await expect(page.getByText('École retirée')).toBeVisible()
    expect(seen.some((r) => r.method === 'DELETE' && r.path === '/account/admin/schools/ENIS')).toBe(true)
})

test('the overview and the statistics show the replies the students marked', async ({ page }) => {
    const metric = (total: number) => ({ total, series: [] })
    const dashboard = { metrics: { email_sent: metric(20), email_opened: metric(10), replies: metric(3), user_registered: metric(5) } }
    await mockServices(page, {
        'GET /statistics/admin/statistics/overview': dashboard,
        'GET /statistics/admin/statistics/payments': { from: '2026-12-01', to: '2026-12-11', completed: 3, failed: 1, abandoned: 2, success_rate: 0.75, days: [{ day: '2026-12-02', completed: 3, failed: 1, abandoned: 2 }], by_stage: [{ stage: 'pending_timeout', count: 1 }], by_reason: [{ reason: 'declined', count: 1 }], by_code: [{ code: '116', count: 1 }, { code: '999', count: 1 }] },
        'GET /payments/admin/payments/failures': { total: 1, items: [{ id: 'p1', user_id: 'u1', plan_name: 'Premium', amount_millimes: 35000, status: 'failed', stage: 'return_failed', reason: 'declined', provider: 'flouci', provider_ref: 'fl-pay-123', method: 'card', code: '116', detail: 'bank said no', created_at: '2026-12-02T10:00:00Z' }] },
        'GET /account/admin/users/u1': { id: 'u1', name: 'Amel Ben Salah', email: 'amel@example.tn', role: 'candidate', status: 'active', language: 'fr', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
        'GET /statistics/admin/statistics/sources': { from: '2026-12-01', to: '2026-12-11', sources: [{ source: 'chatgpt', metrics: { user_registered: metric(30) } }, { source: 'unknown', metrics: { user_registered: metric(10) } }] },
        'GET /statistics/admin/statistics/funnel': {
            from: '2026-12-01',
            to: '2026-12-11',
            total: { source: 'all', registered: 40, first_cv: { count: 20, rate: 0.5 }, first_application: { count: 10, rate: 0.25 }, paid: { count: 2, rate: 0.05 }, revenue_millimes: 70000 },
            sources: [
                { source: 'chatgpt', registered: 30, first_cv: { count: 15, rate: 0.5 }, first_application: { count: 9, rate: 0.3 }, paid: { count: 2, rate: 0.07 }, revenue_millimes: 70000 },
                { source: 'unknown', registered: 10, first_cv: { count: 5, rate: 0.5 }, first_application: { count: 1, rate: 0.1 }, paid: { count: 0, rate: 0 }, revenue_millimes: 0 },
            ],
        },
        'GET /statistics/admin/statistics/active-subscriptions': { from: '2026-12-01', to: '2026-12-11', current: 12, series: [{ day: '2026-12-11', value: 11 }] },
    })
    await signIn(page, ADMIN)
    await expect(page.getByText('50 % ouvertes par le recruteur · 3 réponses')).toBeVisible()
    await page.route('https://e2e.test/umami/**', (route) => route.fulfill({ contentType: 'text/html', body: '<p>Umami board</p>' }))
    await page.goto('/admin/stats')
    await expect(page.getByText('Réponses reçues')).toBeVisible()
    // The payments report: abandoned is its own figure, and a bank code reads as its cause (an unknown one as its code).
    await expect(page.getByText('Abandonnés', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Solde insuffisant (116)')).toBeVisible()
    await expect(page.getByText('Code 999')).toBeVisible()
    // Where the students come from: the funnel per source, shares of the previous step, and a small cohort flagged.
    await expect(page.getByRole('heading', { name: 'Entonnoir par source' })).toBeVisible()
    const funnel = page.getByRole('region', { name: 'Entonnoir par source' })
    await expect(funnel.getByRole('row', { name: /ChatGPT/ })).toContainText('15 · 50 % (50 %)')
    await expect(funnel.getByRole('row', { name: /Inconnue/ })).toContainText('Trop peu pour conclure')
    await expect(page.getByText('Les abonnements offerts ne sont pas comptés')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Abonnements actifs' }).getByText('12', { exact: true })).toBeVisible()
    // The failed payments table names the student.
    await expect(page.getByRole('link', { name: /Amel Ben Salah/ })).toHaveAttribute('href', '/admin/users/u1')
    await expect(page.getByText('35,000 TND')).toBeVisible()
    await expect(page.getByText('fl-pay-123')).toBeVisible()
    await expect(page.getByText('2026-12-02 10:00:00 UTC')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Copier pour Flouci' })).toBeVisible()
    // The site traffic: the Umami share board inside the page, and a link to open it on its own.
    await expect(page.getByRole('heading', { name: 'Trafic du site' })).toBeVisible()
    await expect(page.frameLocator('iframe[title="Trafic du site"]').getByText('Umami board')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Ouvrir dans Umami' })).toHaveAttribute('href', 'https://e2e.test/umami/share/board')
})

test('the team searches the schools, and the PFE books through job-api', async ({ page }) => {
    const asked: string[] = []
    await mockServices(page, {
        'GET /job/admin/books': (_req: Request, url: URL) => {
            const q = url.searchParams.get('q') ?? ''
            asked.push(q)
            return { items: [], total: 0, page: 1, page_size: 20, counts: { published: 3 } }
        },
    })
    await signIn(page, ADMIN)
    await page.getByRole('link', { name: 'Écoles' }).click()
    await expect(page.getByText('ENET’Com — École Nationale d’Électronique et des Télécommunications de Sfax')).toBeVisible()
    await page.getByLabel('Chercher').fill('electronique')
    await expect(page.getByText('ENET’Com — École Nationale d’Électronique et des Télécommunications de Sfax')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Modifier ENSI' })).toHaveCount(0)
    await page.getByLabel('Chercher').fill('nulle part')
    await expect(page.getByText('Rien ne correspond à « nulle part ».')).toBeVisible()

    await page.goto('/admin/books')
    await page.getByLabel('Chercher').fill('  Société  ')
    await expect.poll(() => asked.at(-1)).toBe('Société')
    await expect(page.getByText('Rien ne correspond à « Société ».')).toBeVisible()
})

test('the team sees the CVs a student imported', async ({ page }) => {
    const id = '0e2e0000-0000-4000-8000-0000000000a1'
    await mockServices(page, {
        [`GET /account/admin/users/${id}`]: { id, name: 'Amel Ben Salah', email: 'amel@example.tn', role: 'candidate', status: 'active', language: 'fr', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
        [`GET /resume/admin/users/${id}/usage`]: [404, {}],
        [`GET /email/admin/users/${id}/usage`]: [404, {}],
        [`GET /resume/admin/users/${id}/uploads`]: { items: [{ id: 'f1', resume_id: 'r1', kind: 'original', format: 'docx', filename: 'amel-cv.docx', content_type: 'application/octet-stream', size_bytes: 3, sha256: '', created_at: '2026-02-01T00:00:00Z' }] },
    })
    await signIn(page, ADMIN)
    await expect(page).toHaveURL(/\/admin$/)
    await page.goto(`/admin/users/${id}`)
    await page.getByRole('button', { name: 'CV importés' }).click()
    await expect(page.getByRole('dialog').getByText('amel-cv.docx')).toBeVisible()
    const saved = page.waitForEvent('download')
    await page.getByRole('dialog').getByRole('button', { name: 'Télécharger' }).click()
    expect((await saved).suggestedFilename()).toBe('amel-cv.docx')
})
