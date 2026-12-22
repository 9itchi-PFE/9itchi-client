import type { Streak } from '@/types/streak'
import { api } from './ApiService'

const StreakService = {
    // Silent: an account-api without the route (404, 501) or a failure hides the flame and is never a ui_error.
    get: () => api('account').get<Streak>('/users/me/streak', { optional: true }),
}

export default StreakService
