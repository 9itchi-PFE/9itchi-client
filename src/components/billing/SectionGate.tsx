'use client'

import type { PropsWithChildren } from 'react'
import { PaywallProvider } from './Lock'

// SectionGate shows every page, sign-up steps included: a closed section is seen, only its actions are locked (useLock
// opens the subscription Paywall it provides).
export default function SectionGate({ children }: PropsWithChildren) {
    return <PaywallProvider>{children}</PaywallProvider>
}
