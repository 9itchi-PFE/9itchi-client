import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import TutorialService from '@/services/TutorialService'
import type { TutorialEdit, TutorialList } from '@/types/tutorial'

export const tutorialKeys = { list: ['account', 'tutorials'] as const, admin: ['account', 'admin-tutorials'] as const }

export function useTutorials() {
    return useQuery({
        queryKey: tutorialKeys.list,
        queryFn: async () => (await TutorialService.list()).data,
        staleTime: 60 * 1000,
    })
}

// useWelcomeSeen closes the popup video at once, then tells the service.
export function useWelcomeSeen() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (id: string) => TutorialService.welcomeSeen(id),
        onMutate: () => qc.setQueryData<TutorialList>(tutorialKeys.list, (d) => d && { ...d, welcome: null }),
    })
}

export function useAdminTutorials() {
    return useQuery({
        queryKey: tutorialKeys.admin,
        queryFn: async () => (await TutorialService.adminList()).data.items,
        // Read again while Mux is still preparing a video.
        refetchInterval: (q) => (q.state.data?.some((v) => v.processing) ? 3000 : false),
    })
}

export function useSaveTutorial() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: async ({ id, edit, file }: { id?: string; edit: TutorialEdit; file?: File }) => {
            if (id) return void (await TutorialService.update(id, edit))
            const { data } = await TutorialService.create(edit)
            await TutorialService.upload(data.upload_url, file!)
        },
        onSuccess: () => qc.invalidateQueries({ queryKey: ['account'] }),
    })
}
