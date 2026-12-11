'use client'

import { useEffect } from 'react'
import { useLocale } from 'next-intl'
import { useSessionContext } from '@/components/auth/AuthProvider/SessionContext'
import { useMySubscription } from '@/hooks/usePlans'
import { identify } from '@/lib/track'

// AnalyticsIdentity tells Umami who is looking, by kind only: role, plan name and language, so the board can be
// filtered by them. Again when the plan or the language changes. An admin is identified as such to be left out.
export default function AnalyticsIdentity() {
    const { user } = useSessionContext()
    const lang = useLocale()
    const role = user?.role
    const sub = useMySubscription(role === 'candidate')
    const plan = sub.data ? (sub.data.is_free ? 'free' : sub.data.plan.name.toLowerCase()) : undefined
    useEffect(() => {
        if (!role) identify(null)
        else if (role === 'admin') identify({ role, plan: 'admin', lang })
        else if (plan) identify({ role, plan, lang })
    }, [role, plan, lang])
    return null
}
