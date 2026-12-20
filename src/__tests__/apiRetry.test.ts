import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/track', () => ({ trackUiError: vi.fn() }))

type Api = typeof import('@/services/ApiService')
let mod: Api
let trackUiError: ReturnType<typeof vi.fn>
let win: EventTarget

const fail = (config: InternalAxiosRequestConfig, status?: number, code = 'ERR_NETWORK') =>
    Promise.reject(
        new AxiosError('failed', status ? 'ERR_BAD_RESPONSE' : code, config, null, status ? { status, statusText: '', headers: {}, config, data: {} } : undefined),
    )
const ok = (config: InternalAxiosRequestConfig) => Promise.resolve({ status: 200, statusText: 'OK', headers: {}, config, data: { ok: true } })

// script plays one outcome per call: a status, 'network', 'cancel' or 'ok'.
function script(...outcomes: (number | 'network' | 'cancel' | 'ok')[]) {
    return scriptFor('job', ...outcomes)
}

function scriptFor(service: 'job' | 'payments', ...outcomes: (number | 'network' | 'cancel' | 'ok')[]) {
    const calls: string[] = []
    const adapter: AxiosAdapter = (config) => {
        calls.push(`${config.method} ${config.url}`)
        const o = outcomes[Math.min(calls.length - 1, outcomes.length - 1)]
        if (o === 'ok') return ok(config)
        if (o === 'network') return fail(config)
        if (o === 'cancel') return fail(config, undefined, 'ERR_CANCELED')
        return fail(config, o)
    }
    mod.api(service).defaults.adapter = adapter
    return calls
}

beforeAll(async () => {
    win = new EventTarget()
    vi.stubGlobal('window', win)
    mod = await import('@/services/ApiService')
    trackUiError = (await import('@/lib/track')).trackUiError as unknown as ReturnType<typeof vi.fn>
    mod.setSessionReady(true)
})

beforeEach(() => {
    trackUiError.mockClear()
    vi.spyOn(Math, 'random').mockReturnValue(0)
    win.dispatchEvent(new Event('pageshow'))
})

afterEach(() => vi.restoreAllMocks())

describe('retry of reads', () => {
    it.each(['network', 502, 503, 504] as const)('retries a GET once after %s and counts nothing when it then answers', async (first) => {
        const calls = script(first, 'ok')
        const res = await mod.api('job').get('/public/jobs/1')
        expect(res.data).toEqual({ ok: true })
        expect(calls).toHaveLength(2)
        expect(trackUiError).not.toHaveBeenCalled()
    })

    it('counts the failure once, after the retry fails too', async () => {
        const calls = script(503)
        await expect(mod.api('job').get('/public/jobs/1')).rejects.toBeTruthy()
        expect(calls).toHaveLength(2)
        expect(trackUiError).toHaveBeenCalledTimes(1)
        expect(trackUiError).toHaveBeenCalledWith(503, 'job')
    })

    it('counts a lost connection as network after the retry', async () => {
        script('network')
        await expect(mod.api('job').get('/jobs')).rejects.toBeTruthy()
        expect(trackUiError).toHaveBeenCalledWith('network', 'job')
    })

    it.each(['post', 'put', 'delete', 'patch'] as const)('never retries a %s', async (method) => {
        const calls = script(503)
        await expect(mod.api('job')[method]('/x', {})).rejects.toBeTruthy()
        expect(calls).toHaveLength(1)
        expect(trackUiError).toHaveBeenCalledTimes(1)
    })

    it('does not retry or count a cancelled call', async () => {
        const calls = script('cancel')
        await expect(mod.api('job').get('/jobs')).rejects.toBeTruthy()
        expect(calls).toHaveLength(1)
        expect(trackUiError).not.toHaveBeenCalled()
    })

    it.each([400, 404, 500])('does not retry a %s', async (status) => {
        const calls = script(status)
        await expect(mod.api('job').get('/jobs')).rejects.toBeTruthy()
        expect(calls).toHaveLength(1)
        expect(trackUiError).toHaveBeenCalledTimes(status >= 500 ? 1 : 0)
    })

    it('does not count a call aborted by leaving the page', async () => {
        const calls = script('network')
        win.dispatchEvent(new Event('pagehide'))
        await expect(mod.api('job').get('/jobs')).rejects.toBeTruthy()
        expect(calls).toHaveLength(1)
        expect(trackUiError).not.toHaveBeenCalled()
    })

    it('does not count an optional call', async () => {
        script(503)
        await expect(mod.api('payments').get('/plans', { optional: true })).rejects.toBeTruthy()
        expect(trackUiError).not.toHaveBeenCalled()
    })
})

describe('query retry', () => {
    it('stops after two tries and never retries a 4xx', () => {
        const e = (status: number) => new AxiosError('x', 'ERR_BAD_REQUEST', undefined, null, { status, statusText: '', headers: {}, config: {} as InternalAxiosRequestConfig, data: {} })
        expect(mod.shouldRetryQuery(0, e(503))).toBe(true)
        expect(mod.shouldRetryQuery(1, new Error('network'))).toBe(true)
        expect(mod.shouldRetryQuery(2, e(503))).toBe(false)
        expect(mod.shouldRetryQuery(0, e(404))).toBe(false)
    })

    it('gives one more round only when axios already retried the call', () => {
        const retried = new AxiosError('x', 'ERR_BAD_RESPONSE', { _netRetried: true } as unknown as InternalAxiosRequestConfig, null, {
            status: 503,
            statusText: '',
            headers: {},
            config: {} as InternalAxiosRequestConfig,
            data: {},
        })
        expect(mod.shouldRetryQuery(0, retried)).toBe(true)
        expect(mod.shouldRetryQuery(1, retried)).toBe(false)
    })
})

describe('plans are optional', () => {
    it('a failing GET /plans rejects without a ui_error, so the public pages show no number', async () => {
        const { default: PaymentService } = await import('@/services/PaymentService')
        const calls = scriptFor('payments', 503)
        await expect(PaymentService.listPlans()).rejects.toBeTruthy()
        expect(calls).toHaveLength(2)
        expect(trackUiError).not.toHaveBeenCalled()
    })
})
