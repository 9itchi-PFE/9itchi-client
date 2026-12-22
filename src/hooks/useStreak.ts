import { useQuery } from '@tanstack/react-query'
import { readStreak } from '@/lib/streak'
import StreakService from '@/services/StreakService'

export const streakKey = ['account', 'streak'] as const

// Fresh for a minute, read again when the tab regains focus and every 2 minutes while the tab is visible (react-query
// pauses the interval in a hidden tab). A missing route or an error leaves no data: the flame stays hidden.
export const streakQueryOptions = (enabled: boolean) => ({
    queryKey: streakKey,
    queryFn: async () => readStreak((await StreakService.get()).data),
    enabled,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: true,
    refetchInterval: 2 * 60 * 1000,
    refetchIntervalInBackground: false,
    retry: false,
})

// useStreak is the flame of a signed-in student (enabled), nothing for an admin or a signed-out visitor.
export function useStreak(enabled: boolean) {
    return useQuery(streakQueryOptions(enabled))
}
