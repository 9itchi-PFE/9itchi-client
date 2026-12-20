export type NextStepKey = 'gmail' | 'offer' | 'easy'
export type NextStep = { key: NextStepKey; done: boolean; current: boolean; href?: string }

// nextSteps is the way from a CV that was just read to a first application: connect Gmail, pick an offer, apply in 1 click.
// The CV is done by the time this shows. The first step not done is the current one and carries the link; the last is
// only told, the student does it on the offer.
export function nextSteps(gmailConnected: boolean): NextStep[] {
    return [
        { key: 'gmail', done: gmailConnected, current: !gmailConnected, href: '/settings/gmail' },
        { key: 'offer', done: false, current: gmailConnected, href: '/jobs' },
        { key: 'easy', done: false, current: false },
    ]
}
