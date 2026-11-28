import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import AccountService from '@/services/AccountService'

export const exemptionKeys = { all: ['account', 'verification-exemptions'] as const }

// useVerificationExemptions reads the email domains whose sign-ups skip the emailed code (admin).
export function useVerificationExemptions() {
    return useQuery({
        queryKey: exemptionKeys.all,
        queryFn: async () => (await AccountService.listVerificationExemptions()).data.items,
    })
}

// The two below read the list again.
export function useAddVerificationExemption() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: async (domain: string) => (await AccountService.addVerificationExemption(domain)).data,
        onSuccess: () => qc.invalidateQueries({ queryKey: exemptionKeys.all }),
    })
}

export function useRemoveVerificationExemption() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (domain: string) => AccountService.removeVerificationExemption(domain),
        onSuccess: () => qc.invalidateQueries({ queryKey: exemptionKeys.all }),
    })
}
