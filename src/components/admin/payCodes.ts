export const STAGES = ['checkout_error', 'return_failed', 'pending_timeout']
export const REASONS = ['provider_unavailable', 'provider_error', 'declined', 'abandoned', 'unknown']

// The causes a bank or Flouci gives for a payment that did not go through, by code (messages: admin.payCause_<cause>).
export const PAY_CAUSES = [
    'cvv',
    'balance',
    'limit',
    'pinBlocked',
    'cardNumber',
    'amount',
    'issuer',
    'refused',
    'bankDown',
    'bankSilent',
    'secure3d',
    'cancelled',
    'otpTimeout',
    'otpNotOpened',
    'otpAttempts',
    'sessionExpired',
    'noAttempts',
    'gateway',
] as const
export type PayCause = (typeof PAY_CAUSES)[number]

const CODES: Record<PayCause, string[]> = {
    cvv: ['140'],
    balance: ['116'],
    limit: ['100', '121', '903'],
    pinBlocked: ['106'],
    cardNumber: ['111', '125'],
    amount: ['110'],
    issuer: ['103'],
    refused: ['120', '100827'],
    bankDown: ['910', '76'],
    bankSilent: ['100801'],
    secure3d: ['-2019', '-2006', '341016'],
    cancelled: ['341018', '342034'],
    otpTimeout: ['341022'],
    otpNotOpened: ['341023'],
    otpAttempts: ['341024'],
    sessionExpired: ['-2007'],
    noAttempts: ['-2013'],
    gateway: ['151018', '151019'],
}

const BY_CODE = new Map<string, PayCause>(PAY_CAUSES.flatMap((c) => CODES[c].map((code) => [code, c] as const)))

// causeOf is the cause of a code, or undefined for a code that is not known (the card then shows "Code <n>").
export const causeOf = (code: string | number): PayCause | undefined => BY_CODE.get(String(code))
