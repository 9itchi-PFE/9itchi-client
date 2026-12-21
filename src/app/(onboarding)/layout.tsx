import type { PropsWithChildren } from 'react'
import ActivityPing from '@/components/ActivityPing'
import SectionGate from '@/components/billing/SectionGate'

// The sign-up steps have their own header (rendered by each page with its step number). A step whose section the
// plan closes is skipped (SectionGate).
export default function Layout({ children }: PropsWithChildren) {
    return (
        <div className="min-h-screen min-h-dvh">
            <SectionGate>{children}</SectionGate>
            <ActivityPing />
        </div>
    )
}
