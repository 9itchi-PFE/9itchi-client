import axios from 'axios'
import { getServiceBaseUrl } from '@/configs/services.config'
import type { ActivityEvent } from '@/lib/track'
import { api, getAuthToken } from './ApiService'

// An account-api without the route (404, 501) is not asked again until the page is reloaded.
let unsupported = false
const isMissing = (status: number | undefined) => status === 404 || status === 501

// An empty label (a page view) is left out, and so are the events when there are none.
const body = (page: string, interactions: number, events: ActivityEvent[]) => ({
    page,
    interactions,
    ...(events.length ? { events: events.map((e) => (e.label ? e : { at: e.at, page: e.page, kind: e.kind })) } : {}),
})

const ActivityService = {
    // ping tells account-api the student was active: the page (folded path), how many interactions since the last
    // ping and, when there are some, the click trail (events, 100 at most; an older account-api ignores the field).
    // Silent: a failure is never shown nor counted as ui_error (optional).
    ping: async (page: string, interactions: number, events: ActivityEvent[] = []) => {
        if (unsupported) return
        try {
            await api('account').post('/users/me/activity', body(page, interactions, events), { optional: true })
        } catch (err) {
            if (isMissing(axios.isAxiosError(err) ? err.response?.status : undefined)) unsupported = true
        }
    },
    // pingOnLeave is the ping of a page being left. sendBeacon cannot carry the Authorization header, so a keepalive
    // fetch is used; without a token nothing is sent.
    pingOnLeave: (page: string, interactions: number, events: ActivityEvent[] = []) => {
        const token = getAuthToken()
        if (unsupported || !token || typeof fetch === 'undefined') return
        fetch(`${getServiceBaseUrl('account')}/users/me/activity`, {
            method: 'POST',
            keepalive: true,
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(body(page, interactions, events)),
        })
            .then((res) => {
                if (isMissing(res.status)) unsupported = true
            })
            .catch(() => {})
    },
}

export default ActivityService
