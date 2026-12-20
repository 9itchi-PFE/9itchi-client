import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { track, trackCheckoutFailed } from '@/lib/track'
import PaymentService from '@/services/PaymentService'
import { planKey, type MySubscription, type Plan } from '@/types/plan'

export const billingKeys = {
    plans: ['plans'] as const,
    subscription: ['subscription'] as const,
    payments: ['payments'] as const,
    issuer: ['receipt-issuer'] as const,
    student: ['student-discount'] as const,
    autoPromo: ['auto-promo'] as const,
    offerBanner: ['offer-banner'] as const,
}

// usePlans reads the public price list. Most screens only decorate with it (the free count on the public pages, badges),
// so a failure is not counted as ui_error and gives no data: callers read `data?.items` and fall back (no number).
export function usePlans() {
    return useQuery({ queryKey: billingKeys.plans, queryFn: async () => (await PaymentService.listPlans()).data, retry: 1 })
}

export function useMySubscription(enabled = true) {
    return useQuery({ queryKey: billingKeys.subscription, queryFn: async () => (await PaymentService.mySubscription()).data, enabled })
}

// usePayments lists the completed payments: the receipts.
export function usePayments() {
    return useQuery({ queryKey: billingKeys.payments, queryFn: async () => (await PaymentService.listPayments()).data.items })
}

// useReceiptIssuer reads the legal information of the receipts. It changes rarely: one read is kept for the visit.
export function useReceiptIssuer() {
    return useQuery({ queryKey: billingKeys.issuer, queryFn: async () => (await PaymentService.receiptIssuer()).data, staleTime: Infinity })
}

// useMyStudentDiscount says whether the student discount applies to the signed-in student at checkout.
export function useMyStudentDiscount() {
    return useQuery({ queryKey: billingKeys.student, queryFn: async () => (await PaymentService.myStudentDiscount()).data })
}

// useMyAutoPromo is the code the subscribe form applies by itself ("" when the team switched it off).
export function useMyAutoPromo() {
    return useQuery({ queryKey: billingKeys.autoPromo, queryFn: async () => (await PaymentService.myAutoPromo()).data })
}

// useMyOfferBanner is the offer to count down to (null: no banner); read again every minute.
export function useMyOfferBanner() {
    return useQuery({
        queryKey: billingKeys.offerBanner,
        queryFn: async () => (await PaymentService.myOfferBanner()).data,
        staleTime: 60_000,
        refetchInterval: 60_000,
    })
}

export function useValidatePromo() {
    return useMutation({ mutationFn: async (input: { code: string; plan_id: string }) => (await PaymentService.validatePromo(input)).data })
}

// useCheckout opens a payment; from says where the attempt comes from (the form, or « try again » after a return from
// Flouci) so repeated starts can be told apart.
export function useCheckout(from: 'form' | 'retry' = 'form') {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: async (input: { plan_id: string; promo_code?: string }) => (await PaymentService.checkout(input)).data,
        onMutate: (input) => {
            const plan = qc.getQueryData<{ items: Plan[] }>(billingKeys.plans)?.items.find((p) => p.id === input.plan_id)
            track('checkout_start', { plan: plan ? planKey(plan) : 'unknown', from })
        },
        onError: (e) => trackCheckoutFailed(e),
    })
}

// useVerifyPayment asks payments-api where a payment stands; once it is completed everything the plan changes is read again.
export function useVerifyPayment() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: async (input: { id: string; outcome?: 'failed' }) => (await PaymentService.verifyPayment(input.id, input.outcome)).data,
        onSuccess: (p) => {
            if (p.status !== 'completed') return
            qc.invalidateQueries({ queryKey: billingKeys.subscription })
            qc.invalidateQueries({ queryKey: billingKeys.payments })
            qc.invalidateQueries({ queryKey: ['downloads'] })
        },
    })
}

// useSetRenewal stops the renewal of the subscription (renews false) or resumes it.
export function useSetRenewal() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: async (renews: boolean) => (await (renews ? PaymentService.resumeSubscription() : PaymentService.cancelSubscription())).data,
        onSuccess: (s) => qc.setQueryData<MySubscription>(billingKeys.subscription, s),
    })
}
