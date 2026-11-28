import { useSessionContext } from '@/components/auth/AuthProvider'
import { ADMIN } from '@/constants/roles.constant'
import { canOpen, opens } from '@/lib/sections'
import { useMySubscription } from './usePlans'

// useSections reads which sections of the app the student may open, from the quotas of GET /subscriptions/me
// (plan and grant merged). While they load, or when they cannot be read, everything stays open (like the services).
export function useSections() {
    const admin = useSessionContext().user?.role === ADMIN
    const sub = useMySubscription()
    const quotas = admin || sub.isError ? undefined : sub.data?.plan?.quotas
    return {
        loading: !admin && sub.isPending,
        quotas,
        admin,
        canOpen: (path: string) => canOpen(path, quotas, admin),
        opens: (key: string) => opens(quotas, key),
    }
}
