import { expect, test } from '@playwright/test'
import { STUDENT, mockServices, signIn } from './services'

const CONVERSATION = { id: 'c1', user_id: STUDENT.id, unread_count: 0, created_at: '2026-11-25T10:00:00Z', updated_at: '2026-11-25T10:00:00Z' }

test('an empty support chat shows the platform empty state, and a subject starts the message', async ({ page }) => {
    await mockServices(page, {
        'POST /chat/conversations': CONVERSATION,
        'GET /chat/conversations/c1/messages': { items: [], total: 0 },
    })
    await signIn(page, STUDENT)
    await page.goto('/support')
    await expect(page.getByRole('heading', { name: 'Écris-nous' })).toBeVisible()
    await page.getByRole('button', { name: 'Mon CV', exact: true }).click()
    await expect(page.getByPlaceholder('Écrire un message')).not.toHaveValue('')
})

const chat = {
    'POST /chat/conversations': CONVERSATION,
    'GET /chat/conversations/c1/messages': { items: [], total: 0 },
    'POST /chat/conversations/c1/messages': { id: 'm1', conversation_id: 'c1', sender_id: STUDENT.id, content: 'Bonjour', created_at: '2026-12-15T10:00:00Z' },
}

test('the floating button opens the chat over the page, sends, and closes', async ({ page }) => {
    const seen = await mockServices(page, chat)
    await signIn(page, STUDENT)
    await page.goto('/jobs')
    const open = page.getByRole('button', { name: 'Ouvrir l’aide' })
    await expect(open).toBeVisible()
    // Nothing is created for a student who does not ask for help.
    expect(seen.filter((r) => r.method === 'POST' && r.path === '/chat/conversations')).toHaveLength(0)

    await open.click()
    const panel = page.getByRole('dialog', { name: 'Aide' })
    await panel.getByPlaceholder('Écrire un message').fill('Bonjour')
    await panel.getByRole('button', { name: 'Envoyer' }).click()
    await expect(panel.getByRole('log')).toContainText('Bonjour')
    expect(seen.find((r) => r.method === 'POST' && r.path === '/chat/conversations/c1/messages')?.body).toEqual({ content: 'Bonjour' })
    await expect(page).toHaveURL(/\/jobs/)

    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(open).toBeFocused()

    await open.click()
    await panel.getByRole('button', { name: 'Fermer' }).click()
    await expect(panel).toBeHidden()
})

test('the floating button counts unread messages, and is not on the support page', async ({ page }) => {
    await mockServices(page, { ...chat, 'GET /chat/user/global-unread-count': { unread_count: 2 } })
    await signIn(page, STUDENT)
    await page.goto('/jobs')
    await expect(page.getByRole('button', { name: 'Ouvrir l’aide (2 messages non lus)' })).toBeVisible()
    await page.goto('/support')
    await expect(page.getByRole('heading', { name: 'Écris-nous' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Ouvrir l’aide/ })).toHaveCount(0)
})

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')

test('a picture can be attached, sent and seen in the conversation', async ({ page }) => {
    const url = `data:image/png;base64,${PNG.toString('base64')}`
    let sent = ''
    await mockServices(page, {
        ...chat,
        'POST /chat/conversations/c1/images': (req: { headers(): Record<string, string>; postDataBuffer(): Buffer | null }) => {
            sent = `${req.headers()['content-type']}\n${req.postDataBuffer()?.toString('latin1')}`
            return { id: 'm2', conversation_id: 'c1', sender_id: STUDENT.id, content: '', image_url: url, created_at: '2026-12-15T10:00:00Z' }
        },
    })
    await signIn(page, STUDENT)
    await page.goto('/jobs')
    await page.getByRole('button', { name: 'Ouvrir l’aide' }).click()
    const panel = page.getByRole('dialog', { name: 'Aide' })
    await expect(panel.getByRole('button', { name: 'Ajouter une image' })).toBeVisible()
    const input = panel.locator('input[type=file]')
    const send = panel.getByRole('button', { name: 'Envoyer' })

    // Not a picture: said at once, nothing to send.
    await input.setInputFiles({ name: 'cv.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') })
    await expect(panel.getByRole('alert')).toContainText('5 Mo')
    await expect(send).toBeDisabled()

    await input.setInputFiles({ name: 'recu.png', mimeType: 'image/png', buffer: PNG })
    await expect(panel.getByRole('img', { name: 'recu.png' })).toBeVisible()
    await panel.getByRole('button', { name: 'Retirer' }).click()
    await expect(send).toBeDisabled()

    await input.setInputFiles({ name: 'recu.png', mimeType: 'image/png', buffer: PNG })
    await send.click()
    await expect(panel.getByRole('log').getByRole('img', { name: 'Image' })).toBeVisible()
    await expect(panel.getByRole('img', { name: 'recu.png' })).toHaveCount(0)
    expect(sent).toContain('multipart/form-data')
    expect(sent).toContain('filename="recu.png"')
})
