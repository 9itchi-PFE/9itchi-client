import { describe, expect, it } from 'vitest'
import { groupTotal, keyShare, levelOf, parseQuota, tokenProblem } from '@/components/admin/credits'
import type { Integration } from '@/types/statistics'

const item = (over: Partial<Integration>): Integration => ({
    provider: 'gemini',
    label: 'Gemini',
    kind: 'ai',
    unit: 'tokens',
    quota: 0,
    used: 0,
    remaining: 0,
    percent: 0,
    has_token: false,
    token_hint: '',
    keys: [],
    ...over,
})

describe('levelOf', () => {
    it('warns from 70 % and turns urgent from 90 %', () => {
        expect([0, 69, 70, 89, 90, 140].map(levelOf)).toEqual(['ok', 'ok', 'warn', 'warn', 'high', 'high'])
    })
})

describe('groupTotal', () => {
    it('adds up only the providers of the kind that have a quota', () => {
        const items = [
            item({ provider: 'gemini', quota: 1000, used: 250 }),
            item({ provider: 'openai', quota: 3000, used: 750 }),
            item({ provider: 'x', quota: 0, used: 999 }),
            item({ provider: 'llamaindex', kind: 'plugin', quota: 100, used: 90 }),
        ]
        expect(groupTotal(items, 'ai')).toEqual({ used: 1000, quota: 4000, percent: 25 })
        expect(groupTotal(items, 'plugin')).toEqual({ used: 90, quota: 100, percent: 90 })
    })
    it('has no percent without any quota', () => {
        expect(groupTotal([item({ used: 5 })], 'ai').percent).toBeNull()
    })
})

describe('parseQuota', () => {
    it('reads a whole number, tolerating spaces and commas, and an empty field', () => {
        expect(parseQuota('1 500,000')).toBe(1500000)
        expect(parseQuota(' ')).toBe('')
        expect(parseQuota('12.5')).toBeNull()
        expect(parseQuota('-3')).toBeNull()
        expect(parseQuota('abc')).toBeNull()
    })
})

describe('keyShare', () => {
    it('gives the whole percent of the month one key served', () => {
        expect(keyShare(250, 1000)).toBe(25)
        expect(keyShare(1, 3)).toBe(33)
        expect(keyShare(0, 1000)).toBe(0)
    })
    it('is 0 without any use and never over 100', () => {
        expect(keyShare(5, 0)).toBe(0)
        expect(keyShare(120, 100)).toBe(100)
    })
})

describe('tokenProblem', () => {
    it('accepts one key, trimmed', () => {
        expect(tokenProblem('  sk-abc123  ')).toBeNull()
    })
    it('refuses an empty field, a space or a comma inside, and over 512 characters', () => {
        expect(tokenProblem('   ')).toBe('empty')
        expect(tokenProblem('k1,k2')).toBe('invalid')
        expect(tokenProblem('k1 k2')).toBe('invalid')
        expect(tokenProblem('a'.repeat(513))).toBe('invalid')
        expect(tokenProblem('a'.repeat(512))).toBeNull()
    })
})
