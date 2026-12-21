'use client'

import { useEffect } from 'react'
import { useLocale } from 'next-intl'
import { useSessionContext } from '@/components/auth/AuthProvider/SessionContext'
import { useMe } from '@/hooks/useAccount'
import { useMySubscription } from '@/hooks/usePlans'
import { identify } from '@/lib/track'

// AnalyticsIdentity tells Umami who is looking: role, plan name, language and the pseudonymous tracking_id of the
// account (never an email, a name or the raw id), so the board can be filtered and one student followed. Again when
// the plan or the language changes. An admin is identified as such to be left out. It waits for /users/me to answer
// (or fail: an old account-api has no tracking_id) so a student is not identified anonymously first.
export default function AnalyticsIdentity() {
    const { user } = useSessionContext()
    const lang = useLocale()
    const role = user?.role
    const sub = useMySubscription(role === 'candidate')
    const me = useMe(role === 'candidate')
    const plan = sub.data ? (sub.data.is_free ? 'free' : sub.data.plan.name.toLowerCase()) : undefined
    const meSettled = me.isSuccess || me.isError
    const trackingId = me.data?.tracking_id
    useEffect(() => {
        if (!role) identify(null)
        else if (role === 'admin') identify({ role, plan: 'admin', lang })
        else if (plan && meSettled) identify({ role, plan, lang, ...(trackingId ? { trackingId } : {}) })
    }, [role, plan, lang, meSettled, trackingId])
    return null
}
