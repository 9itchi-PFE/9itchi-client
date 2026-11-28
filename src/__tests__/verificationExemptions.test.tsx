import { renderToStaticMarkup } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import { AxiosError, AxiosHeaders } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import VerificationScreen, { exemptDomain, exemptionError } from '@/components/admin/VerificationScreen'
import { afterSignUp } from '@/components/auth/SignUp'
import AccountService from '@/services/AccountService'
import fr from '../../messages/fr.json'

const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), delete: vi.fn() }))
vi.mock('@/services/ApiService', () => ({ api: () => http }))
const signIn = vi.hoisted(() => vi.fn())
vi.mock('next-auth/react', () => ({ signIn }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }), usePathname: () => '/admin/users' }))
const list = vi.hoisted(() => ({ data: undefined as { domain: string; created_at: string }[] | undefined }))
vi.mock('@/hooks/useVerificationExemptions', () => ({
    useVerificationExemptions: () => ({ data: list.data, isLoading: false, isError: false, refetch: vi.fn() }),
    useAddVerificationExemption: () => ({ mutate: vi.fn(), isPending: false }),
    useRemoveVerificationExemption: () => ({ mutate: vi.fn(), isPending: false }),
}))

const render = () =>
    renderToStaticMarkup(
        <NextIntlClientProvider locale="fr" messages={fr} timeZone="Africa/Tunis">
            <VerificationScreen />
        </NextIntlClientProvider>,
    )

const refused = (status: number, error: string) =>
    new AxiosError('refused', String(status), undefined, undefined, {
        status,
        data: { error },
        statusText: '',
        headers: {},
        config: { headers: new AxiosHeaders() },
    })

beforeEach(() => vi.clearAllMocks())

describe('the domains exempt from the emailed code', () => {
    it('lists each domain with the day it was added and a way to remove it', () => {
        list.data = [{ domain: 'iit.ens.tn', created_at: '2026-03-02T10:00:00Z' }]
        const html = render()
        expect(html).toContain('@iit.ens.tn')
        expect(html).toContain('2 mars 2026')
        expect(html).toContain('aria-label="Retirer iit.ens.tn"')
        expect(html).toContain('placeholder="@domaine"')
        expect(html).toContain('pas de réduction étudiant')
    })
    it('says when there is none', () => {
        list.data = []
        expect(render()).toContain(fr.admin.exEmpty)
    })
    it('adds and removes a domain on account-api', async () => {
        http.post.mockResolvedValue({ data: { domain: 'iit.ens.tn', created_at: '2026-03-02T10:00:00Z' } })
        await AccountService.addVerificationExemption(exemptDomain('  @IIT.ens.tn '))
        expect(http.post).toHaveBeenCalledWith('/admin/verification-exemptions', { domain: 'iit.ens.tn' })
        await AccountService.removeVerificationExemption('iit.ens.tn')
        expect(http.delete).toHaveBeenCalledWith('/admin/verification-exemptions/iit.ens.tn')
        await AccountService.listVerificationExemptions()
        expect(http.get).toHaveBeenCalledWith('/admin/verification-exemptions')
    })
    it('explains a refused domain in the language of the app', () => {
        expect(exemptionError(refused(400, 'invalid domain'))).toEqual({ key: 'exInvalid' })
        expect(exemptionError(refused(409, 'domain already exempt'))).toEqual({ key: 'exDuplicate' })
        expect(exemptionError(refused(500, 'boom'))).toEqual({ text: 'boom' })
        expect(exemptionError(new Error('x'))).toEqual({ key: 'stateError' })
    })
})

describe('a sign-up', () => {
    it('opens the session at once for an exempt domain, without the code screen', async () => {
        signIn.mockResolvedValue({ ok: true, error: null })
        const user = { id: 'u1', name: 'Amal', email: 'amal@iit.ens.tn', role: 'candidate', status: 'active' }
        const next = await afterSignUp({ verification_required: false, email: user.email, user, access_token: 'at', refresh_token: 'rt' }, user.email)
        expect(signIn).toHaveBeenCalledWith('tokens', { access_token: 'at', refresh_token: 'rt', redirect: false })
        expect(next).toBe('/resumes/upload')
    })
    it('asks for the emailed code otherwise', async () => {
        const next = await afterSignUp({ verification_required: true, email: 'amal@gmail.com' }, 'amal@gmail.com')
        expect(signIn).not.toHaveBeenCalled()
        expect(next).toBe('/auth/verify-email?email=amal%40gmail.com&new=1')
    })
    it('fails when the session cannot open', async () => {
        signIn.mockResolvedValue({ error: 'CredentialsSignin' })
        const user = { id: 'u1', name: 'Amal', email: 'amal@iit.ens.tn', role: 'candidate', status: 'active' }
        await expect(
            afterSignUp({ verification_required: false, email: user.email, user, access_token: 'at', refresh_token: 'rt' }, user.email),
        ).rejects.toThrow()
    })
})
