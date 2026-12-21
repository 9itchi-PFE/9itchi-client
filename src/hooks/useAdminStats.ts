import { keepPreviousData, useQuery } from '@tanstack/react-query'
import PaymentService from '@/services/PaymentService'
import ResumeService from '@/services/ResumeService'
import StatisticsService from '@/services/StatisticsService'

// useAdminStats reads every metric between two days; while another period loads, the figures already shown stay.
export function useAdminStats(range: { from: string; to: string }) {
    return useQuery({
        queryKey: ['admin', 'stats', range.from, range.to],
        queryFn: async () => (await StatisticsService.overview(range)).data,
        placeholderData: keepPreviousData,
    })
}

// usePaymentStats reads how the payments went (completed, failed, and why) between two days.
export function usePaymentStats(range: { from: string; to: string }) {
    return useQuery({
        queryKey: ['admin', 'stats', 'payments', range.from, range.to],
        queryFn: async () => (await StatisticsService.payments(range)).data,
        placeholderData: keepPreviousData,
    })
}

// useSourceStats reads the counters split by acquisition source between two days.
export function useSourceStats(range: { from: string; to: string }) {
    return useQuery({
        queryKey: ['admin', 'stats', 'sources', range.from, range.to],
        queryFn: async () => (await StatisticsService.sources(range)).data,
        placeholderData: keepPreviousData,
    })
}

// useFunnelStats reads the cohort funnel (registered, CV, first application, paid) per source.
export function useFunnelStats(range: { from: string; to: string }) {
    return useQuery({
        queryKey: ['admin', 'stats', 'funnel', range.from, range.to],
        queryFn: async () => (await StatisticsService.funnel(range)).data,
        placeholderData: keepPreviousData,
    })
}

// useActiveSubscriptions reads how many students have a paid subscription running, per day and now.
export function useActiveSubscriptions(range: { from: string; to: string }) {
    return useQuery({
        queryKey: ['admin', 'stats', 'active-subscriptions', range.from, range.to],
        queryFn: async () => (await StatisticsService.activeSubscriptions(range)).data,
        placeholderData: keepPreviousData,
    })
}

export type FailureKind = 'failed' | 'abandoned' | 'all'

// usePaymentFailures lists the payments that failed or were abandoned between two days, newest first (limit rows).
export function usePaymentFailures(range: { from: string; to: string }, kind: FailureKind, limit: number) {
    return useQuery({
        queryKey: ['admin', 'stats', 'payment-failures', range.from, range.to, kind, limit],
        queryFn: async () => (await PaymentService.paymentFailures({ ...range, kind, limit })).data,
        placeholderData: keepPreviousData,
    })
}
// useCvFailures lists the CV imports whose reading failed between two days, newest first (limit rows).
export function useCvFailures(range: { from: string; to: string }, limit: number) {
    return useQuery({
        queryKey: ['admin', 'stats', 'cv-failures', range.from, range.to, limit],
        queryFn: async () => (await ResumeService.cvFailures({ ...range, limit })).data,
        placeholderData: keepPreviousData,
    })
}
