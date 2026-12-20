'use client'

import { useState, type PropsWithChildren } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { shouldRetryQuery } from '@/services/ApiService'

export default function QueryProvider({ children }: PropsWithChildren) {
    const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: shouldRetryQuery } } }))
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
