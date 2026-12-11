import { errorStatus } from '@/services/ApiService'
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import JobService from '@/services/JobService'
import { track } from '@/lib/track'
import type { Book, Job, JobList, JobQuery } from '@/types/job'
import type { CompanyLogo } from '@/types/logo'
import { getServiceBaseUrl } from '@/configs/services.config'
import { companyKey } from '@/components/jobs/offer'

export const jobKeys = {
    all: ['jobs'] as const,
    list: (q: JobQuery) => ['jobs', 'list', q] as const,
    // total is the count of a query alone (tab badges, empty search suggestions).
    total: (q: JobQuery) => ['jobs', 'total', q] as const,
    counts: ['jobs', 'counts'] as const,
    one: (id: string) => ['jobs', 'one', id] as const,
    similar: (id: string) => ['jobs', 'similar', id] as const,
    books: (page: number) => ['books', page] as const,
    book: (id: string) => ['books', 'one', id] as const,
    logos: ['logos'] as const,
}

export function useJobList(q: JobQuery, enabled = true) {
    return useQuery({
        queryKey: jobKeys.list(q),
        queryFn: async () => (await JobService.listJobs(q)).data,
        placeholderData: keepPreviousData,
        enabled,
    })
}

export function useJobCounts() {
    return useQuery({ queryKey: jobKeys.counts, queryFn: async () => (await JobService.counts()).data })
}

export function useJob(id: string | undefined) {
    return useQuery({ queryKey: jobKeys.one(id ?? ''), queryFn: async () => (await JobService.getJob(id!)).data, enabled: !!id })
}

// usePublicJob reads an offer for someone with no account (a link that was shared).
export function usePublicJob(id: string) {
    return useQuery({
        queryKey: [...jobKeys.all, 'public', id],
        queryFn: async () => (await JobService.publicJob(id)).data,
        retry: (count, err) => errorStatus(err) !== 404 && count < 2,
    })
}

// usePublicCompanyOffers reads the first page of a company's open offers, for someone with no account.
export function usePublicCompanyOffers(company: string) {
    return useQuery({
        queryKey: [...jobKeys.all, 'public', 'company', company],
        queryFn: async () => (await JobService.publicOffers({ company })).data,
        enabled: company !== '',
        retry: false,
    })
}

export function useSimilarJobs(id: string, enabled: boolean) {
    return useQuery({ queryKey: jobKeys.similar(id), queryFn: async () => (await JobService.similarJobs(id)).data, enabled })
}

export function useBooks(page = 1) {
    return useQuery({ queryKey: jobKeys.books(page), queryFn: async () => (await JobService.listBooks(page)).data })
}

// useAllBooks reads the PFE books page by page (50 at a time); the list screen asks for the next page.
export function useAllBooks() {
    return useInfiniteQuery({
        queryKey: [...jobKeys.books(0), 'all'],
        initialPageParam: 1,
        queryFn: async ({ pageParam }) => (await JobService.listBooks(pageParam, 50)).data,
        getNextPageParam: (last) => (last.page * last.page_size < last.total ? last.page + 1 : undefined),
    })
}

export function useBook(id: string) {
    return useQuery({ queryKey: jobKeys.book(id), queryFn: async () => (await JobService.getBook(id)).data, enabled: !!id })
}

// markSaved flips the saved flag of one offer in every cached list, offer and book, so the bookmark answers at once.
function markSaved(qc: QueryClient, id: string, saved: boolean) {
    qc.setQueriesData<JobList>({ queryKey: ['jobs', 'list'] }, (d) => (d?.items ? { ...d, items: d.items.map((j) => (j.id === id ? { ...j, saved } : j)) } : d))
    qc.setQueryData<Job>(jobKeys.one(id), (d) => (d ? { ...d, saved } : d))
    qc.setQueriesData<Book>({ queryKey: ['books', 'one'] }, (d) => (d?.jobs ? { ...d, jobs: d.jobs.map((j) => (j.id === id ? { ...j, saved } : j)) } : d))
}

// useToggleSave keeps or forgets an offer; on failure the bookmark goes back.
export function useToggleSave() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: ({ id, saved }: { id: string; saved: boolean }) => (saved ? JobService.saveJob(id) : JobService.unsaveJob(id)),
        onMutate: ({ id, saved }) => {
            if (saved) track('offer_save')
            markSaved(qc, id, saved)
        },
        onError: (_e, { id, saved }) => markSaved(qc, id, !saved),
        onSettled: () => {
            qc.invalidateQueries({ queryKey: jobKeys.counts })
            qc.invalidateQueries({ queryKey: ['jobs', 'list', { tab: 'saved' }] })
            qc.invalidateQueries({ queryKey: ['jobs', 'total', { tab: 'saved' }] })
        },
    })
}

const byKey = (items: CompanyLogo[]) => new Map(items.map((l) => [l.key, l]))

// useLogos is every company that has a logo, by key, read once and kept a while: a list of offers shows them
// without asking for each one.
export function useLogos() {
    return useQuery({
        queryKey: jobKeys.logos,
        queryFn: async () => (await JobService.logos()).data.items,
        select: byKey,
        staleTime: 5 * 60 * 1000,
        retry: false,
    })
}

// logoUrl is the address of a company's logo image, or undefined when it has none.
export function logoUrl(logos: Map<string, CompanyLogo> | undefined, company: string): string | undefined {
    const logo = logos?.get(companyKey(company))
    return logo ? `${getServiceBaseUrl('job')}/public/logos/${encodeURIComponent(logo.key)}?v=${logo.version}` : undefined
}

// withLogo and withoutLogo change the cached list of logos after the team sets or removes one.
export function withLogo(items: CompanyLogo[] | undefined, logo: CompanyLogo): CompanyLogo[] {
    return [...(items ?? []).filter((l) => l.key !== logo.key), logo]
}

export function withoutLogo(items: CompanyLogo[] | undefined, company: string): CompanyLogo[] | undefined {
    return items?.filter((l) => l.key !== companyKey(company))
}

// useUploadLogo and useDeleteLogo let the team set a company's logo; every offer of that company shows it.
export function useUploadLogo() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: async ({ company, file }: { company: string; file: Blob }) => (await JobService.uploadLogo(company, file)).data,
        // The list is cached by the browser for 5 minutes: a refetch would bring the old logo back, so the answer is
        // written into it instead.
        onSuccess: (logo) => qc.setQueryData<CompanyLogo[]>(jobKeys.logos, (items) => withLogo(items, logo)),
    })
}

export function useDeleteLogo() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (company: string) => JobService.deleteLogo(company),
        onSuccess: (_, company) => qc.setQueryData<CompanyLogo[]>(jobKeys.logos, (items) => withoutLogo(items, company)),
    })
}
