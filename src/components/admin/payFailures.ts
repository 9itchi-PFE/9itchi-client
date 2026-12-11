import { causeOf, type PayCause } from './payCodes'
import { tnd } from '@/components/billing/billing'
import type { PaymentFailure } from '@/types/plan'

// amountOf writes millimes as TND with three decimals (a missing amount is 0).
export const amountOf = (millimes: number | undefined, locale: string) => `${tnd(millimes ?? 0, locale)} TND`

// shortId is what shows for a student whose account could not be read.
export const shortId = (id: string | undefined) => (id ?? '').slice(0, 8) || '–'

export type FailureCause = { cause?: PayCause; reason?: string; code?: string }

// failureCause says what to write as the cause of a payment: the label of its bank code when known, else its reason,
// else "Code <n>" when only an unknown code is there. Nothing: all undefined.
export function failureCause(f: Pick<PaymentFailure, 'code' | 'reason'>): FailureCause {
    const code = f.code ? String(f.code) : undefined
    const cause = code ? causeOf(code) : undefined
    if (cause) return { cause, code }
    if (f.reason) return { reason: f.reason, code }
    return { code }
}

// What goes to Flouci support: their payment id, ours, the time in UTC, the amount, the method and the bank's answer.
// Never the student (no name, email or user id): this leaves the platform.
const utcOf = (iso?: string) => {
    const d = iso ? new Date(iso) : null
    return d && !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 19).replace('T', ' ') : ''
}
export { utcOf }
const tndPlain = (m?: number) => ((m ?? 0) / 1000).toFixed(3)

const CSV_HEAD = ['flouci_payment_id', 'developer_tracking_id', 'created_utc', 'amount_tnd', 'method', 'code', 'detail', 'stage', 'reason']

// csvCell quotes a cell that has a comma, a quote or a line break (quotes doubled), and defuses a leading = + @ (spreadsheet formulas).
const csvCell = (v: string) => {
    const s = /^[=+@]/.test(v) ? `'${v}` : v
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

// failuresCsv is the rows as a CSV (UTF-8 BOM so Excel reads the accents, CRLF lines).
export function failuresCsv(items: PaymentFailure[]): string {
    const rows = items.map((f) =>
        [f.provider_ref, f.id, utcOf(f.created_at), tndPlain(f.amount_millimes), f.method, f.code === undefined ? '' : String(f.code), f.detail, f.stage, f.reason]
            .map((v) => csvCell(v ?? ''))
            .join(','),
    )
    return '\uFEFF' + [CSV_HEAD.join(','), ...rows].join('\r\n') + '\r\n'
}

// failuresText is the rows as text to paste into a message to Flouci: one block per payment.
export function failuresText(items: PaymentFailure[]): string {
    return items
        .map((f) =>
            [
                `Flouci payment_id: ${f.provider_ref ?? ''}`,
                `developer_tracking_id: ${f.id ?? ''}`,
                `Created (UTC): ${utcOf(f.created_at)}`,
                `Amount: ${tndPlain(f.amount_millimes)} TND`,
                `Method: ${f.method ?? ''}`,
                `Bank code: ${f.code ?? ''}${f.detail ? ` - ${f.detail}` : ''}`,
            ].join('\n'),
        )
        .join('\n\n')
}
