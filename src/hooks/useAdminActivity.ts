import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { isMissingRoute } from '@/components/admin/activity'
import { useSessionContext } from '@/components/auth/AuthProvider'
import { ADMIN } from '@/constants/roles.constant'
import AccountService from '@/services/AccountService'
import { shouldRetryQuery } from '@/services/ApiService'
import PaymentService from '@/services/PaymentService'

export const adminActivityKeys = {
    student: (id: string, days: number) => ['admin', 'activity', 'student', id, days] as const,
    events: (id: string, day: string | null, limit: number) => ['admin', 'activity', 'events', id, day, limit] as const,
    overview: (days: number, page: number, limit: number) => ['admin', 'activity', 'overview', days, page, limit] as const,
    subscribers: ['admin', 'subscriptions', 'active'] as const,
}

// useActiveSubscribers reads, in one call, the students whose subscription is running (payments-api), cached for a
// minute; nothing is asked for a non-admin. A failure (404 on an older payments-api, 403, any error) is left to the
// caller: it hides Free/Paid rather than call everyone Free.
export function useActiveSubscribers() {
    const admin = useSessionContext().user?.role === ADMIN
    return useQuery({
        queryKey: adminActivityKeys.subscribers,
        queryFn: async () => (await PaymentService.activeSubscribers()).data,
        enabled: admin,
        staleTime: 60_000,
        retry: shouldRetryQuery,
    })
}

// useStudentActivity reads the active days of one student; its own query, so a failure leaves the rest of the file.
export function useStudentActivity(id: string, days: number) {
    return useQuery({
        queryKey: adminActivityKeys.student(id, days),
        queryFn: async () => (await AccountService.userActivity(id, days)).data,
        enabled: !!id,
        retry: 1,
    })
}

// useStudentActivityEvents reads the trail of one day; nothing is asked until a day is selected, and an account-api
// without the route (404, 501) is not asked again.
export function useStudentActivityEvents(id: string, day: string | null, limit: number) {
    return useQuery({
        queryKey: adminActivityKeys.events(id, day, limit),
        queryFn: async () => (await AccountService.userActivityEvents(id, day as string, limit)).data,
        enabled: !!id && !!day,
        retry: (count, error) => count < 1 && !isMissingRoute(error),
    })
}

// useActivityOverview reads every student with their activity over the last `days` days; the rows shown stay while another page loads.
export function useActivityOverview(days: number, page: number, limit: number) {
    return useQuery({
        queryKey: adminActivityKeys.overview(days, page, limit),
        queryFn: async () => (await AccountService.activityOverview({ days, page, limit })).data,
        placeholderData: keepPreviousData,
        retry: 1,
    })
}
