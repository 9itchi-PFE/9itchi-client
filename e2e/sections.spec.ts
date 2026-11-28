import { expect, test } from '@playwright/test'
import { STUDENT, mockServices, signIn } from './services'

// The Free plan closes every section but the offers (app_<section> = 0 in its quotas).
const closed = { app_resumes: 0, app_books: 0, app_applications: 0, app_outreach: 0, app_alerts: 0, ai_matches_per_month: 0, ai_scores_per_day: 0 }
const FREE = { id: 'p-free', name: 'Free', price: 0, duration_days: 36500, active: true, quotas: { free_applications: 3, ...closed } }
const free = { 'GET /payments/subscriptions/me': { subscription: null, plan: FREE, is_free: true } }

test('a free student sees only the offers and the subscription offer on a closed section', async ({ page }) => {
    await mockServices(page, free)
    await signIn(page, STUDENT)
    await page.goto('/jobs')
    const nav = page.getByRole('navigation', { name: 'Navigation principale' }).first()
    await expect(nav.getByRole('link', { name: 'Offres' })).toBeVisible()
    for (const name of ['Mon CV', 'Candidatures', 'Radar recruteurs', 'Email depuis un lien']) await expect(nav.getByRole('link', { name })).toHaveCount(0)

    await page.goto('/applications')
    await expect(page.getByText('Cette partie fait partie de l’abonnement')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Voir les offres' })).toHaveAttribute('href', '/settings/billing')
})

test('a free student skips the closed sign-up steps', async ({ page }) => {
    await mockServices(page, free)
    await signIn(page, STUDENT)
    await page.goto('/resumes/upload')
    await page.waitForURL((u) => u.pathname === '/jobs')
})
