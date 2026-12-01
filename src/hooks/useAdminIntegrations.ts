import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import StatisticsService from '@/services/StatisticsService'
import type { IntegrationKeyCreate, IntegrationKeyUpdate, IntegrationUpdate } from '@/types/statistics'

const key = ['admin', 'integrations'] as const

// useIntegrations reads the monthly consumption and quota of every AI provider and plugin.
export function useIntegrations() {
    return useQuery({ queryKey: key, queryFn: async () => (await StatisticsService.integrations()).data, refetchInterval: 60_000 })
}

// useUpdateIntegration changes a quota, then reads the figures again.
export function useUpdateIntegration() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: async ({ provider, input }: { provider: string; input: IntegrationUpdate }) =>
            (await StatisticsService.updateIntegration(provider, input)).data,
        onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    })
}

// useAddKey adds an API key to a provider (409 when it is already there).
export function useAddKey() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: async ({ provider, input }: { provider: string; input: IntegrationKeyCreate }) => (await StatisticsService.addKey(provider, input)).data,
        onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    })
}

// useUpdateKey renames an admin key, turns it on or off, or replaces its value.
export function useUpdateKey() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: async ({ provider, id, input }: { provider: string; id: string; input: IntegrationKeyUpdate }) =>
            (await StatisticsService.updateKey(provider, id, input)).data,
        onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    })
}

// useDeleteKey removes an admin key.
export function useDeleteKey() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: async ({ provider, id }: { provider: string; id: string }) => {
            await StatisticsService.deleteKey(provider, id)
        },
        onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    })
}
