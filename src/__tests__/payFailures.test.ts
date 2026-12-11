import { describe, expect, it } from 'vitest'
import { amountOf, failureCause, failuresCsv, failuresText, shortId } from '@/components/admin/payFailures'

describe('payment failures', () => {
    it('writes millimes as TND with three decimals, 0 when missing', () => {
        expect(amountOf(35000, 'fr')).toBe('35,000 TND')
        expect(amountOf(35500, 'en')).toBe('35.500 TND')
        expect(amountOf(undefined, 'en')).toBe('0.000 TND')
    })

    it('shortens an id', () => {
        expect(shortId('381c50d7-1b2e-4c3d-9e8f-0a1b2c3d4e5f')).toBe('381c50d7')
        expect(shortId(undefined)).toBe('–')
    })

    it('names the cause by its code, else its reason, else the unknown code', () => {
        expect(failureCause({ code: '116', reason: 'declined' })).toEqual({ cause: 'balance', code: '116' })
        expect(failureCause({ code: '999', reason: 'declined' })).toEqual({ reason: 'declined', code: '999' })
        expect(failureCause({ code: '999' })).toEqual({ code: '999' })
        expect(failureCause({})).toEqual({})
    })
})

const row = {
    id: 'trk-1',
    provider_ref: 'fl-9',
    user_id: 'u-secret',
    plan_name: 'Premium',
    amount_millimes: 35500,
    method: 'card',
    code: '116',
    detail: 'Solde, "insuffisant"',
    stage: 'return_failed',
    reason: 'declined',
    created_at: '2026-12-02T10:00:05Z',
}

describe('the report for Flouci', () => {
    it('builds a CSV with a BOM, escaped cells and no student data', () => {
        const csv = failuresCsv([row, { ...row, id: 'trk-2', detail: '=cmd', code: '-2019' }])
        expect(csv.charCodeAt(0)).toBe(0xfeff)
        const lines = csv.slice(1).split('\r\n')
        expect(lines[0]).toBe('flouci_payment_id,developer_tracking_id,created_utc,amount_tnd,method,code,detail,stage,reason')
        expect(lines[1]).toBe('fl-9,trk-1,2026-12-02 10:00:05,35.500,card,116,"Solde, ""insuffisant""",return_failed,declined')
        expect(lines[2]).toContain(",-2019,'=cmd,")
        expect(csv).not.toContain('u-secret')
        expect(csv).not.toContain('Premium')
    })

    it('tolerates missing fields', () => {
        expect(failuresCsv([{}]).slice(1).split('\r\n')[1]).toBe(',,,0.000,,,,,')
    })

    it('builds one text block per payment, without the student', () => {
        const text = failuresText([row, { ...row, id: 'trk-2', detail: undefined }])
        const [a, b] = text.split('\n\n')
        expect(a).toBe(
            ['Flouci payment_id: fl-9', 'developer_tracking_id: trk-1', 'Created (UTC): 2026-12-02 10:00:05', 'Amount: 35.500 TND', 'Method: card', 'Bank code: 116 - Solde, "insuffisant"'].join('\n'),
        )
        expect(b).toContain('Bank code: 116')
        expect(b).not.toContain(' - ')
        expect(text).not.toContain('u-secret')
    })
})
