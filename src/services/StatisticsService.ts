import type { ActiveSubscriptions, Dashboard, FunnelReport, Integration, PaymentReport, SourcesReport, IntegrationKey, IntegrationKeyCreate, IntegrationKeyUpdate, IntegrationUpdate, Integrations } from '@/types/statistics'
import { api } from './ApiService'

type Range = { from: string; to: string }

const StatisticsService = {
    // overview returns every metric, day by day, between two days (YYYY-MM-DD, 366 days at most).
    overview: (params?: Range) => api('statistics').get<Dashboard>(`/admin/statistics/overview`, { params }),
    registrations: (params?: Range) => api('statistics').get<Dashboard>(`/admin/statistics/registrations`, { params }),
    emails: (params?: Range) => api('statistics').get<Dashboard>(`/admin/statistics/emails`, { params }),
    subscriptions: (params?: Range) => api('statistics').get<Dashboard>(`/admin/statistics/subscriptions`, { params }),
    revenue: (params?: Range) => api('statistics').get<Dashboard>(`/admin/statistics/revenue`, { params }),
    // payments is the success rate of the payments, per day, with where and why the failed ones stopped.
    payments: (params?: Range) => api('statistics').get<PaymentReport>(`/admin/statistics/payments`, { params }),
    // sources splits the registrations, CVs, applications and payments by where the student came from.
    sources: (params?: Range) => api('statistics').get<SourcesReport>(`/admin/statistics/sources`, { params }),
    // funnel follows the students registered in the range, per source: CV, first application, payment.
    funnel: (params?: Range) => api('statistics').get<FunnelReport>(`/admin/statistics/funnel`, { params }),
    // activeSubscriptions counts the students with a paid subscription running, day by day and now.
    activeSubscriptions: (params?: Range) => api('statistics').get<ActiveSubscriptions>(`/admin/statistics/active-subscriptions`, { params }),
    integrations: () => api('statistics').get<Integrations>(`/admin/integrations`),
    updateIntegration: (provider: string, data: IntegrationUpdate) => api('statistics').put<Integration>(`/admin/integrations/${provider}`, data),
    // Keys of a provider: 'env-' ids come from the server configuration and are refused here (400).
    addKey: (provider: string, data: IntegrationKeyCreate) => api('statistics').post<IntegrationKey>(`/admin/integrations/${provider}/keys`, data),
    updateKey: (provider: string, id: string, data: IntegrationKeyUpdate) =>
        api('statistics').patch<IntegrationKey>(`/admin/integrations/${provider}/keys/${id}`, data),
    deleteKey: (provider: string, id: string) => api('statistics').delete(`/admin/integrations/${provider}/keys/${id}`),
}

export default StatisticsService
