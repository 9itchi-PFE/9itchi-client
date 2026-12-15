import { expect, test, type Page } from '@playwright/test'
import { ADMIN, STUDENT, mockServices, signIn } from './services'

const video = (id: string, title: string, extra: Record<string, unknown> = {}) => ({
    id,
    title,
    description: `Description de ${title}.`,
    duration: 36,
    playback_id: `demo-${id}`,
    position: 0,
    percent: 0,
    completed: false,
    ...extra,
})
const VIDEOS = [video('v1', 'Bienvenue sur 9itchi'), video('v2', 'Importer son CV', { percent: 100, completed: true })]

// Nothing is read from Mux in a test: the player is there, its stream is not.
const noStream = (page: Page) => page.route(/https:\/\/[^/]*(mux\.com|litix\.io)\//, (r) => r.abort())

test('the popup video opens, stays closed once passed, and opens again for another video', async ({ page }) => {
    await noStream(page)
    let welcome: string | null = 'v1'
    const seen = await mockServices(page, {
        'GET /account/tutorials': () => ({ items: VIDEOS, welcome }),
        'POST /account/tutorials/v1/seen': () => {
            welcome = null
            return {}
        },
    })
    await signIn(page, STUDENT)
    await page.goto('/jobs')
    const dialog = page.getByRole('dialog', { name: 'Bienvenue sur 9itchi' })
    await expect(dialog.locator('mux-player')).toHaveAttribute('playback-id', 'demo-v1')
    await dialog.getByRole('button', { name: 'Passer' }).click()
    await expect(dialog).toBeHidden()
    await expect.poll(() => seen.some((r) => r.path === '/account/tutorials/v1/seen')).toBe(true)
    await page.reload()
    await expect(page.getByRole('link', { name: 'Tutos' })).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    welcome = 'v2'
    await page.reload()
    await expect(page.getByRole('dialog', { name: 'Importer son CV' })).toBeVisible()
})

test('a student opens the list, watches a video, and the player reports progress', async ({ page }) => {
    await noStream(page)
    const seen = await mockServices(page, { 'GET /account/tutorials': { items: VIDEOS, welcome: null } })
    await signIn(page, STUDENT)
    await page.goto('/jobs')
    // One of the two videos is not watched yet: the button says so.
    await expect(page.getByRole('link', { name: 'Tutos, 1 à voir' })).toBeVisible()
    await page.getByRole('link', { name: 'Tutos' }).click()
    await expect(page.getByText('1 / 2 vus')).toBeVisible()
    await page.getByRole('link', { name: /Bienvenue sur 9itchi/ }).click()
    await expect(page.getByRole('heading', { name: 'Bienvenue sur 9itchi' })).toBeVisible()
    const player = page.locator('mux-player')
    await expect(player).toHaveAttribute('playback-id', 'demo-v1')
    await player.evaluate((el) => el.dispatchEvent(new Event('play')))
    await expect.poll(() => seen.find((r) => r.path === '/account/tutorials/v1/progress')?.body).toEqual({ event: 'play', current_time: 0, duration: 36 })
})

test('the team uploads a video straight to Mux; a draft never pops up', async ({ page }) => {
    const item = { id: 'a1', title: 'Connecter son Gmail', description: '', duration: 0, status: 'draft', welcome: false, plays: 0, completions: 0, processing: true }
    let items: unknown[] = []
    const seen = await mockServices(page, {
        'GET /account/admin/tutorials': () => ({ items }),
        'PUT /mux-upload': {},
        'POST /account/admin/tutorials': () => {
            items = [item]
            return { id: 'a1', upload_url: 'http://e2e.test/mux-upload' }
        },
    })
    await signIn(page, ADMIN)
    await page.goto('/admin/tutos')
    await page.getByRole('button', { name: 'Ajouter un tuto' }).click()
    const dialog = page.getByRole('dialog', { name: 'Nouveau tuto' })
    await dialog.getByLabel('Titre').fill('Connecter son Gmail')
    await dialog.getByRole('button', { name: 'Publier' }).click()
    await expect(dialog.getByRole('alert')).toHaveText('Choisissez une vidéo.')
    await dialog.getByLabel(/^Vidéo \(/).setInputFiles({ name: 'gmail.webm', mimeType: 'video/webm', buffer: Buffer.from('not a real video') })
    await expect(dialog.getByLabel('Afficher à l’ouverture')).toBeChecked()
    await dialog.getByRole('button', { name: 'Brouillon' }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByText('Préparation en cours…')).toBeVisible()
    const post = seen.find((r) => r.method === 'POST' && r.path === '/account/admin/tutorials')
    expect(post?.body).toEqual({ title: 'Connecter son Gmail', description: '', status: 'draft', welcome: false })
    expect(seen.some((r) => r.method === 'PUT' && r.path === '/mux-upload')).toBe(true)
})
