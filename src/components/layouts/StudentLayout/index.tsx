import type { PropsWithChildren } from 'react'
import ActivityPing from '@/components/ActivityPing'
import OfferBanner from '@/components/billing/OfferBanner'
import RenewalBanner from '@/components/billing/RenewalBanner'
import SectionGate from '@/components/billing/SectionGate'
import SupportLauncher from '@/components/chat/SupportLauncher'
import NotificationsProvider from '@/components/notifications/NotificationsProvider'
import WelcomeTutorial from '@/components/tutorials/WelcomeTutorial'
import StudentHeader from './StudentHeader'

export default function StudentLayout({ children }: PropsWithChildren) {
    return (
        <NotificationsProvider>
            <div className="flex min-h-screen min-h-dvh flex-col">
                <OfferBanner />
                <StudentHeader />
                <WelcomeTutorial />
                <RenewalBanner />
                {/* Room for the bar of sections at the bottom of a phone. */}
                <main className="flex-1 pb-[76px] lg:pb-0">
                    <SectionGate>{children}</SectionGate>
                </main>
                <SupportLauncher />
                <ActivityPing />
            </div>
        </NotificationsProvider>
    )
}
