import { keepPreviousData, useQuery } from '@tanstack/react-query'
import AccountService from '@/services/AccountService'

export const adminActivityKeys = {
    student: (id: string, days: number) => ['admin', 'activity', 'student', id, days] as const,
    overview: (days: number, page: number, limit: number) => ['admin', 'activity', 'overview', days, page, limit] as const,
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

// useActivityOverview reads every student with their activity over the last `days` days; the rows shown stay while another page loads.
export function useActivityOverview(days: number, page: number, limit: number) {
    return useQuery({
        queryKey: adminActivityKeys.overview(days, page, limit),
        queryFn: async () => (await AccountService.activityOverview({ days, page, limit })).data,
        placeholderData: keepPreviousData,
        retry: 1,
    })
}
