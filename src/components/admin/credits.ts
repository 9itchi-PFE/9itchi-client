import type { Integration } from '@/types/statistics'

export type Level = 'ok' | 'warn' | 'high'

// levelOf colors a consumption: calm under 70 % of the quota, a warning from 70, urgent from 90.
export function levelOf(percent: number): Level {
    return percent >= 90 ? 'high' : percent >= 70 ? 'warn' : 'ok'
}

// groupTotal adds up the providers of one kind that have a quota (the others cannot be compared with it).
export function groupTotal(items: Integration[], kind: Integration['kind']): { used: number; quota: number; percent: number | null } {
    const set = items.filter((i) => i.kind === kind && i.quota > 0)
    const used = set.reduce((n, i) => n + i.used, 0)
    const quota = set.reduce((n, i) => n + i.quota, 0)
    return { used, quota, percent: quota > 0 ? Math.round((used / quota) * 100) : null }
}

// parseQuota reads the quota field: a whole number of 0 or more, '' when it was left empty (null = invalid).
export function parseQuota(raw: string): number | '' | null {
    const v = raw.replace(/[\s,]/g, '')
    if (v === '') return ''
    return /^\d{1,15}$/.test(v) ? Number(v) : null
}

// keyShare is the part of the provider's month that one key served, in whole percent (0 when nothing was used).
export function keyShare(used: number, total: number): number {
    return total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0
}

// tokenProblem checks a pasted key as statistics-api does: 'empty', 'invalid' (over 512 characters, or a space or a
// comma inside) or null when it can be sent.
export function tokenProblem(raw: string): 'empty' | 'invalid' | null {
    const v = raw.trim()
    if (v === '') return 'empty'
    return v.length > 512 || /[\s,]/.test(v) ? 'invalid' : null
}
