import axios from 'axios'
import { getServiceBaseUrl } from '@/configs/services.config'
import { api, getAuthToken } from './ApiService'

// An account-api without the route (404, 501) is not asked again until the page is reloaded.
let unsupported = false
const isMissing = (status: number | undefined) => status === 404 || status === 501

const ActivityService = {
    // ping tells account-api the student was active: the page (folded path) and how many interactions since the last
    // ping. Silent: a failure is never shown nor counted as ui_error (optional).
    ping: async (page: string, interactions: number) => {
        if (unsupported) return
        try {
            await api('account').post('/users/me/activity', { page, interactions }, { optional: true })
        } catch (err) {
            if (isMissing(axios.isAxiosError(err) ? err.response?.status : undefined)) unsupported = true
        }
    },
    // pingOnLeave is the ping of a page being left. sendBeacon cannot carry the Authorization header, so a keepalive
    // fetch is used; without a token nothing is sent.
    pingOnLeave: (page: string, interactions: number) => {
        const token = getAuthToken()
        if (unsupported || !token || typeof fetch === 'undefined') return
        fetch(`${getServiceBaseUrl('account')}/users/me/activity`, {
            method: 'POST',
            keepalive: true,
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ page, interactions }),
        })
            .then((res) => {
                if (isMissing(res.status)) unsupported = true
            })
            .catch(() => {})
    },
}

export default ActivityService
