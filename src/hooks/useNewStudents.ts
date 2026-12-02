import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { newStudentsQuery } from '@/components/admin/students'
import AccountService from '@/services/AccountService'
import { adminUserKeys } from './useAdminUsers'

const SEEN_KEY = '9itchi.admin.studentsSeenAt'
const EVERY = 30_000

// markSeen remembers, in this browser, the moment the admin last looked at the students; null if it cannot be kept.
function markSeen(): string | null {
    const now = new Date().toISOString()
    try {
        localStorage.setItem(SEEN_KEY, now)
        return now
    } catch {
        return null
    }
}

function lastSeen(): string | null {
    try {
        return localStorage.getItem(SEEN_KEY)
    } catch {
        return null
    }
}

// useNewStudents counts the students who signed up since the admin last had the students tab open, for the badge
// on the tab. While `viewing` is true the admin is on the tab: the count is 0 and "last seen" follows the clock.
// The very first time there is nothing to compare with, so it starts from now.
export function useNewStudents(viewing: boolean): number {
    const [since, setSince] = useState<string | null>(null)
    useEffect(() => {
        if (viewing) {
            markSeen()
            const id = setInterval(markSeen, EVERY)
            return () => {
                clearInterval(id)
                markSeen()
            }
        }
        setSince(lastSeen() ?? markSeen())
    }, [viewing])
    const { data } = useQuery({
        queryKey: [...adminUserKeys.all, 'new', since],
        queryFn: async () => (await AccountService.listUsers(newStudentsQuery(since as string))).data.total,
        enabled: !!since && !viewing,
        refetchInterval: EVERY,
        retry: 1,
    })
    return viewing ? 0 : (data ?? 0)
}
