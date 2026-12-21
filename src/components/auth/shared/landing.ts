import { getSession } from 'next-auth/react'
import ResumeService from '@/services/ResumeService'
import { setAuthToken } from '@/services/ApiService'

// landingPath sends admins to the admin, a student without a CV to the import (screen 1.2), others to the
// offers or the page they were going to.
export async function landingPath(callbackUrl: string | null): Promise<string> {
    const session = await getSession()
    const safe = safeCallback(callbackUrl)
    if (session?.user?.role === 'admin') return safe?.startsWith('/admin') ? safe : '/admin'
    setAuthToken(session?.accessToken)
    try {
        const { data } = await ResumeService.listResumes()
        if (data.total === 0) return '/resumes/upload'
    } catch {
        // The CV service may be down: the offers page still works.
    }
    return safe ?? '/jobs'
}

// safeCallback keeps only same-site paths, never another origin: a browser reads '/\evil.com' like '//evil.com', and
// drops tabs and line breaks inside an address, so those are refused too.
export const safeCallback = (url: string | null | undefined) =>
    url && /^\/(?![/\\])/.test(url) && !/[\u0000-\u0020\u007f-\u009f\u2028\u2029]/.test(url) ? url : null
