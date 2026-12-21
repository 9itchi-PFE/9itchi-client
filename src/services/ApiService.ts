import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'
import { getServiceBaseUrl, type ServiceName } from '@/configs/services.config'
import { trackUiError } from '@/lib/track'

declare module 'axios' {
    interface AxiosRequestConfig {
        // optional marks a call the page does fine without (a price, a counter): its failure is not counted as ui_error.
        optional?: boolean
    }
}

type CallConfig = InternalAxiosRequestConfig & { _retried?: boolean; _sentToken?: string; _netRetried?: boolean; _counted?: boolean }

const instances = new Map<ServiceName, AxiosInstance>()

// leaving is true while the page is being closed or navigated away from: the browser then aborts the calls in flight,
// which looks like a lost connection but is not a failure of ours.
let leaving = false
if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', () => (leaving = true))
    window.addEventListener('pageshow', () => (leaving = false))
    window.addEventListener('beforeunload', () => {
        leaving = true
        setTimeout(() => (leaving = false), 1000) // the leave can be cancelled (a "leave this page?" prompt)
    })
}

const RETRY_STATUSES = [502, 503, 504]
const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false

// canRetry: one more try for a read (GET) that got no answer or a gateway/overload status. Never a write, never a
// cancelled call, never a timeout (the wait would double), nothing while the page is being left or the device is offline.
export function canRetry(err: unknown, config: { method?: string; _netRetried?: boolean } | undefined): boolean {
    if (!axios.isAxiosError(err) || !config || config._netRetried) return false
    if (config.method?.toLowerCase() !== 'get' || leaving || isOffline()) return false
    if (err.code === 'ERR_CANCELED' || err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') return false
    return err.response ? RETRY_STATUSES.includes(err.response.status) : true
}

export const retryDelayMs = () => 400 + Math.random() * 400

// countsAsUiError: a server failure (status >= 500) or a lost connection. The checks the student can fix (401, 402, 4xx),
// a cancelled call, a call aborted by leaving the page and an offline device are not errors of the page.
export function countsAsUiError(err: unknown): boolean {
    if (!axios.isAxiosError(err) || err.code === 'ERR_CANCELED') return false
    const config = err.config as CallConfig | undefined
    if (config?.optional || config?._counted) return false
    if (err.response) return err.response.status >= 500
    return !leaving && !isOffline()
}

// shouldRetryQuery is the default retry of the data hooks: twice at most, never for an answer that will not change (4xx).
// A call axios already tried twice (_netRetried) gets one more round only, so a failing read never costs more than 4 requests.
export function shouldRetryQuery(count: number, err: unknown): boolean {
    const status = errorStatus(err)
    if (status !== undefined && status >= 400 && status < 500) return false
    const config = axios.isAxiosError(err) ? (err.config as CallConfig | undefined) : undefined
    return count < (config?._netRetried ? 1 : 2)
}

// The service token (AES-GCM encrypted JWT from account-api), set by AxiosProvider from the session.
let authToken: string | undefined
export const setAuthToken = (token: string | undefined) => {
    authToken = token
}
export const getAuthToken = () => authToken

// Calls made while the session is still loading wait for it (at most a few seconds), so a page opened
// directly does not send its first requests without a token.
let markReady: () => void = () => {}
let ready = new Promise<void>((r) => (markReady = r))
export const setSessionReady = (isReady: boolean) => {
    if (isReady) markReady()
    else ready = new Promise<void>((r) => (markReady = r))
}
const waitForSession = () => Promise.race([ready, new Promise<void>((r) => setTimeout(r, 5000))])

// renewToken asks the session for a new token after a 401; one renewal is shared by concurrent calls.
let renewToken: (() => Promise<string | undefined>) | undefined
let renewing: Promise<string | undefined> | undefined
export const setTokenRenewer = (fn: (() => Promise<string | undefined>) | undefined) => {
    renewToken = fn
}
function renewOnce() {
    if (!renewToken) return Promise.resolve(undefined)
    renewing ??= renewToken().finally(() => {
        renewing = undefined
    })
    return renewing
}

// One axios instance per backend service, each sending Authorization: Bearer {token}, retrying once after a 401.
export function api(service: ServiceName): AxiosInstance {
    let instance = instances.get(service)
    if (!instance) {
        instance = axios.create({ baseURL: getServiceBaseUrl(service), timeout: 50000 })
        instance.interceptors.request.use(async (config) => {
            if (!authToken && typeof window !== 'undefined') await waitForSession()
            if (authToken) config.headers.set('Authorization', `Bearer ${authToken}`)
            ;(config as InternalAxiosRequestConfig & { _sentToken?: string })._sentToken = authToken
            return config
        })
        const self = instance
        instance.interceptors.response.use(undefined, async (err) => {
            const config = err?.config as CallConfig | undefined
            if (!axios.isAxiosError(err) || err.response?.status !== 401 || !config || config._retried || !authToken) throw err
            config._retried = true
            // Sent before the session arrived: retry with the current token, no renewal needed.
            const token = config._sentToken && config._sentToken === authToken ? await renewOnce() : authToken
            if (!token) throw err
            authToken = token
            config.headers.set('Authorization', `Bearer ${token}`)
            return self(config)
        })
        // A read that got no answer or a 502/503/504 is tried once more after a short pause (see canRetry).
        instance.interceptors.response.use(undefined, async (err) => {
            const config = err?.config as CallConfig | undefined
            if (!config || !canRetry(err, config)) throw err
            config._netRetried = true
            await new Promise((r) => setTimeout(r, retryDelayMs()))
            if (leaving) throw err
            return self(config)
        })
        // What still fails after that is counted as ui_error (code only; no message, no body), once per call.
        instance.interceptors.response.use(undefined, (err) => {
            if (typeof window !== 'undefined' && countsAsUiError(err)) {
                const config = err.config as CallConfig | undefined
                if (config) config._counted = true
                trackUiError(err.response?.status ?? 'network', service)
            }
            throw err
        })
        instances.set(service, instance)
    }
    return instance
}

// errorMessage reads the backend's {"error": "..."} body.
export function errorStatus(err: unknown): number | undefined {
    return axios.isAxiosError(err) ? err.response?.status : undefined
}
