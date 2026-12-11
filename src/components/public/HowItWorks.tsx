'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { dinars, paidPlan, planText } from '@/components/billing/billing'
import { CompanyBadge } from '@/components/jobs/OfferCard'
import { ButtonLink } from '@/components/ui/Button'
import { Icon, type IconName } from '@/components/ui/icons'
import { usePlans } from '@/hooks/usePlans'
import { cn } from '@/lib/cn'
import { freeApplications } from './HomeScreen'
import PublicHeader, { PublicFooter } from './PublicHeader'

const card = 'flex flex-col gap-3 rounded-[18px] border-[1.5px] border-ink bg-white p-5 shadow-[5px_5px_0_theme(colors.ink)]'
const skill = 'rounded-lg bg-violet-soft px-2 py-0.5 text-[12.5px] font-semibold text-violet-hover'

// HowItWorks is /comment-ca-marche: the way from an offer to an interview in four steps, each beside a small picture
// of the screen it happens on, what 9itchi offers, the free start and the subscription (from payments-api), the
// promise about Gmail and the questions asked most.
export default function HowItWorks() {
    const t = useTranslations('public.how')
    const locale = useLocale()
    const plans = usePlans().data?.items
    const free = freeApplications(plans)
    const paid = paidPlan(plans)
    const paidText = paid ? planText(paid, locale) : null

    const steps: { title: string; text: string; tint: string; picture: ReactNode }[] = [
        { title: t('step1Title'), text: t('step1Text'), tint: 'bg-[#F7F6FF]', picture: <ImportPicture /> },
        { title: t('step2Title'), text: t('step2Text'), tint: 'bg-[#FBFEEB]', picture: <MatchPicture /> },
        { title: t('step3Title'), text: t('step3Text'), tint: 'bg-[#FFF6ED]', picture: <LetterPicture /> },
        { title: t('step4Title'), text: t('step4Text'), tint: 'bg-[#EFF8FF]', picture: <TrackPicture /> },
    ]
    const tools: { title: string; text: string; icon: IconName }[] = [
        { title: t('tool1Title'), text: t('tool1Text'), icon: 'briefcase' },
        { title: t('tool2Title'), text: t('tool2Text'), icon: 'file' },
        { title: t('tool3Title'), text: t('tool3Text'), icon: 'check' },
        { title: t('tool4Title'), text: t('tool4Text'), icon: 'radar' },
    ]
    // Applying without a subscription follows the Free plan: so many applications, or none (then the price).
    const freeAnswer = free > 0 ? t('a3', { count: free }) : paid ? t('a3None', { price: dinars(paid.price, locale) }) : t('a3NonePlain')
    const faq = [1, 2, 3, 4].map((n) => ({ q: t(`q${n}`), a: n === 3 ? freeAnswer : t(`a${n}`) }))

    return (
        <div className="flex min-h-screen min-h-dvh flex-col bg-page">
            <PublicHeader active="how" />
            <main className="flex flex-1 flex-col">
                <section className="border-b border-line-soft">
                    <div className="mx-auto box-border grid w-full max-w-[1240px] items-center gap-12 px-4 pb-16 pt-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_500px] lg:pt-16">
                        <div className="flex flex-col gap-5">
                            <nav aria-label={t('crumbs')} className="text-sm font-semibold text-ink-3">
                                <Link href="/" className="hit text-ink-3 no-underline hover:text-ink">
                                    {t('home')}
                                </Link>
                                <span aria-hidden className="mx-1.5 inline-block rtl:-scale-x-100">
                                    ›
                                </span>
                                <span aria-current="page" className="text-ink">
                                    {t('crumb')}
                                </span>
                            </nav>
                            <h1 className="m-0 font-display text-[38px] font-extrabold leading-[1.02] tracking-[-0.025em] sm:text-[60px]">
                                {t('titleStart')} <span className="bg-[linear-gradient(transparent_62%,theme(colors.lime)_62%)]">{t('titleEnd')}</span>
                            </h1>
                            <p className="m-0 max-w-[520px] text-[17px] leading-relaxed text-ink-2 sm:text-[18px]">{t('intro')}</p>
                            <div className="flex flex-wrap gap-3">
                                <ButtonLink href="/auth/signup" data-track-label="how_hero_signup" size="lg">
                                    {t('signUpFree')}
                                </ButtonLink>
                                <ButtonLink href="#etape-1" size="lg" variant="ghost" className="bg-transparent">
                                    {t('seeSteps')} <span aria-hidden>↓</span>
                                </ButtonLink>
                            </div>
                            {free > 0 ? <span className="text-[13.5px] text-ink-3">{t('note', { count: free })}</span> : null}
                        </div>
                        <div aria-hidden className="relative hidden h-[460px] lg:block">
                            <div className="absolute inset-y-[30px] end-[30px] start-[50px] rounded-[32px] bg-[#EEEBFF]" />
                            <div className={cn(card, 'absolute start-0 top-1.5 w-[330px]')}>
                                <OfferMini />
                            </div>
                            <div className={cn(card, 'absolute end-0 top-[150px] w-[300px]')}>
                                <span className="text-[11.5px] font-bold uppercase tracking-[.08em] text-violet">{t('heroLetter')}</span>
                                <Lines />
                                <span className="flex h-[38px] items-center justify-center rounded-[10px] bg-ink text-[13px] font-semibold text-white">
                                    {t('sendGmail')}
                                </span>
                            </div>
                            <div className="absolute bottom-2.5 start-10 flex w-[300px] items-center gap-3 rounded-2xl bg-ink px-4 py-3.5 text-white shadow-[5px_5px_0_theme(colors.lime)]">
                                <span className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full bg-lime text-ink">
                                    <Icon name="check" size={18} />
                                </span>
                                <span className="flex flex-col gap-0.5">
                                    <b className="text-[13.5px]">{t('heroOpened')}</b>
                                    <span className="text-xs text-white/70">{t('heroOpenedWhen')}</span>
                                </span>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="mx-auto box-border flex w-full max-w-[1120px] flex-col gap-20 px-4 py-16 sm:px-8 lg:gap-24 lg:py-20">
                    <section aria-label={t('stepsLabel')} className="flex flex-col gap-16 lg:gap-20">
                        {steps.map((s, i) => (
                            <div key={s.title} id={`etape-${i + 1}`} className="grid scroll-mt-24 items-center gap-8 lg:grid-cols-2 lg:gap-14">
                                <div className={cn('flex flex-col gap-3.5', i % 2 === 1 && 'lg:order-2')}>
                                    <span className="flex h-12 w-12 items-center justify-center rounded-[14px] border-[1.5px] border-ink bg-lime font-display text-[22px] font-extrabold">
                                        {i + 1}
                                    </span>
                                    <h2 className="m-0 font-display text-[28px] font-extrabold leading-tight sm:text-[34px]">{s.title}</h2>
                                    <p className="m-0 max-w-[460px] text-[16.5px] leading-relaxed text-ink-2">{s.text}</p>
                                </div>
                                <div aria-hidden className={cn('rounded-[24px] p-6 sm:p-10', s.tint, i % 2 === 1 && 'lg:order-1')}>
                                    <div className={card}>{s.picture}</div>
                                </div>
                            </div>
                        ))}
                    </section>

                    <section className="flex flex-col gap-5">
                        <h2 className="m-0 text-center font-display text-[28px] font-extrabold sm:text-[34px]">{t('toolsTitle')}</h2>
                        <ul className="m-0 grid list-none gap-3.5 p-0 sm:grid-cols-2 lg:grid-cols-4">
                            {tools.map((x) => (
                                <li key={x.title} className="flex flex-col gap-2.5 rounded-[18px] border border-line-soft bg-white p-5">
                                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-soft text-violet">
                                        <Icon name={x.icon} size={20} />
                                    </span>
                                    <b className="text-[16.5px]">{x.title}</b>
                                    <span className="text-[14px] leading-relaxed text-ink-3">{x.text}</span>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section id="prix" className="grid scroll-mt-24 gap-5 md:grid-cols-2">
                        <div className="flex flex-col gap-4 rounded-[22px] border border-line-soft bg-white p-7">
                            <span className="font-mono text-xs font-semibold uppercase tracking-[.08em] text-ink-3">{t('freeKicker')}</span>
                            <b className="font-display text-[26px]">{t('freeTitle')}</b>
                            <ul className="m-0 flex list-none flex-col gap-3 p-0">
                                {[t('free1'), t('free2'), free > 0 ? t('free3', { count: free }) : null]
                                    .filter((x): x is string => !!x)
                                    .map((x) => (
                                        <Tick key={x} text={x} />
                                    ))}
                            </ul>
                            <ButtonLink href="/auth/signup" data-track-label="how_plan_free" variant="secondary" size="lg" className="mt-auto border-[1.5px] border-ink">
                                {t('freeCta')}
                            </ButtonLink>
                        </div>
                        <div className="flex flex-col gap-4 rounded-[22px] bg-ink p-7 text-white shadow-[8px_8px_0_theme(colors.lime)]">
                            <span className="font-mono text-xs font-semibold uppercase tracking-[.08em] text-lime">
                                {paid ? t('paidKicker', { price: dinars(paid.price, locale) }) : t('paidKickerNoPrice')}
                            </span>
                            <b className="font-display text-[26px]">{paidText?.tagline || t('paidTitle')}</b>
                            <ul className="m-0 flex list-none flex-col gap-3 p-0">
                                {(paidText?.features.length ? paidText.features : [t('paid1'), t('paid2'), t('paid3'), t('paid4')]).map((x) => (
                                    <Tick key={x} text={x} on />
                                ))}
                            </ul>
                            <ButtonLink href="/auth/signup" data-track-label="how_plan_paid" size="lg" className="mt-auto bg-lime text-ink hover:bg-lime hover:text-ink">
                                {t('paidCta')}
                            </ButtonLink>
                        </div>
                    </section>

                    <section className="flex items-start gap-4 rounded-[20px] border border-[#ABEFC6] bg-[#ECFDF3] p-6">
                        <span className="flex h-12 w-12 flex-none items-center justify-center rounded-[14px] bg-white text-[#067647]">
                            <Icon name="lock" size={22} />
                        </span>
                        <span className="flex flex-col gap-1">
                            <b className="text-[17px]">{t('gmailTitle')}</b>
                            <span className="text-[15px] leading-relaxed text-ink-2">{t('gmailText')}</span>
                        </span>
                    </section>

                    <section id="faq" className="grid scroll-mt-24 gap-8 lg:grid-cols-[320px_minmax(0,1fr)]">
                        <div className="flex flex-col gap-2.5">
                            <h2 className="m-0 font-display text-[28px] font-extrabold leading-tight sm:text-[34px]">{t('faqTitle')}</h2>
                            <span className="text-[15px] text-ink-3">{t('faqText')}</span>
                        </div>
                        <div className="flex flex-col gap-2.5">
                            {faq.map((f, i) => (
                                <details key={f.q} open={i === 0} className="rounded-[14px] border border-line-soft bg-white px-5 py-4">
                                    <summary className="hit cursor-pointer text-base font-semibold">{f.q}</summary>
                                    <p className="m-0 mt-2.5 text-[15px] leading-relaxed text-ink-2">{f.a}</p>
                                </details>
                            ))}
                        </div>
                    </section>

                    <section className="flex flex-col items-start gap-5 rounded-[24px] border-[1.5px] border-ink bg-lime p-7 shadow-[8px_8px_0_theme(colors.ink)] sm:flex-row sm:items-center sm:p-10">
                        <span className="flex flex-col gap-1.5 sm:me-auto">
                            <b className="font-display text-[28px] sm:text-[34px]">{t('endTitle')}</b>
                        </span>
                        <ButtonLink href="/offres" variant="secondary" size="lg" className="border-[1.5px] border-ink">
                            {t('endOffers')}
                        </ButtonLink>
                        <ButtonLink href="/auth/signup" data-track-label="how_footer_signup" size="lg">
                            {t('signUp')}
                        </ButtonLink>
                    </section>
                </div>
            </main>
            <PublicFooter />
        </div>
    )
}

function Tick({ text, on }: { text: string; on?: boolean }) {
    return (
        <li className="flex gap-2.5 text-[15px] leading-snug">
            <span className={cn('mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full text-ink', on ? 'bg-lime' : 'bg-fill')}>
                <Icon name="check" size={13} />
            </span>
            {text}
        </li>
    )
}

const Lines = () => (
    <span className="flex flex-col gap-1.5">
        <span className="h-[7px] rounded bg-line" />
        <span className="h-[7px] w-[88%] rounded bg-line" />
        <span className="h-[7px] w-[70%] rounded bg-line" />
    </span>
)

function OfferMini() {
    const t = useTranslations('public.how')
    return (
        <>
            <span className="flex items-center gap-2.5">
                <CompanyBadge company="Atlas Logiciel" size={36} />
                <span className="flex min-w-0 flex-col me-auto">
                    <b className="text-[13.5px]">Atlas Logiciel</b>
                    <span className="text-xs text-ink-3">{t('demoPlace')}</span>
                </span>
                <span className="rounded-full bg-lime px-2.5 py-1 text-xs font-extrabold">{t('demoFit', { score: 86 })}</span>
            </span>
            <b className="text-[16px] leading-snug">{t('demoTitle')}</b>
            <span className="flex gap-1.5">
                {['Python', 'MQTT', 'React'].map((s) => (
                    <span key={s} className={skill}>
                        {s}
                    </span>
                ))}
            </span>
        </>
    )
}

function ImportPicture() {
    const t = useTranslations('public.how')
    return (
        <>
            <span className="flex flex-col items-center gap-2 rounded-[14px] border-2 border-dashed border-[#B8AEFF] bg-[#F7F6FF] p-5 text-center">
                <Icon name="upload" size={28} className="text-violet" />
                <b className="text-[15px]">cv-2027.pdf</b>
                <span className="text-[12.5px] text-ink-3">{t('reading')}</span>
                <span className="h-1.5 w-[70%] rounded-full bg-[#E7E3FF]">
                    <span className="block h-full w-[72%] rounded-full bg-violet" />
                </span>
            </span>
            {[
                [t('rowSchool'), t('rowSchoolValue')],
                [t('rowSkills'), t('rowSkillsValue')],
                [t('rowExperience'), t('rowExperienceValue')],
            ].map(([a, b]) => (
                <span key={a} className="flex items-center gap-2.5 text-[13.5px]">
                    <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-ok-bg text-ok-fg">
                        <Icon name="check" size={12} />
                    </span>
                    <span className="w-24 flex-none text-ink-3">{a}</span>
                    <b className="font-semibold">{b}</b>
                </span>
            ))}
        </>
    )
}

function MatchPicture() {
    const t = useTranslations('public.how')
    return (
        <>
            <span className="flex flex-wrap gap-1.5">
                {[t('chipDomain'), t('chipCity'), t('chipLength')].map((c) => (
                    <span key={c} className="rounded-full bg-ink px-3 py-1 text-[12.5px] font-semibold text-white">
                        {c}
                    </span>
                ))}
                <span className="rounded-full border border-line px-3 py-1 text-[12.5px] font-semibold text-ink-2">{t('chipMode')}</span>
            </span>
            <span className="flex items-center gap-3 rounded-[14px] border border-line-soft p-3.5">
                <CompanyBadge company="Atlas Logiciel" size={40} />
                <span className="flex min-w-0 flex-col gap-1 me-auto">
                    <b className="text-[14.5px]">{t('demoTitle')}</b>
                    <span className="text-[12.5px] text-ink-3">Atlas Logiciel · {t('demoPlace')}</span>
                </span>
                <span className="flex h-[54px] w-[54px] flex-none items-center justify-center rounded-full bg-[conic-gradient(theme(colors.violet)_0_86%,#E7E3FF_86%_100%)]">
                    <span className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-white text-[13px] font-extrabold">86%</span>
                </span>
            </span>
            <span className="flex items-center gap-2 text-[12.5px] text-ink-3">
                <Icon name="bell" size={14} />
                {t('newForYou')}
            </span>
        </>
    )
}

function LetterPicture() {
    const t = useTranslations('public.how')
    return (
        <>
            <span className="flex justify-between text-[12.5px] text-ink-3">
                <span dir="ltr">rh@atlas-logiciel.example</span>
                <span>{t('words')}</span>
            </span>
            <b className="text-[14.5px]">{t('letterSubject')}</b>
            <Lines />
            <span className="flex items-center gap-2 rounded-[10px] bg-fill px-3 py-2 text-[13px]">
                <b className="text-[#B42318]">PDF</b>CV.pdf
            </span>
            <span className="flex gap-2">
                <span className="flex h-10 flex-1 items-center justify-center rounded-[10px] bg-ink text-[13.5px] font-semibold text-white">
                    {t('sendGmail')}
                </span>
                <span className="flex h-10 items-center justify-center rounded-[10px] border border-line px-3 text-[13.5px] font-semibold">
                    {t('schedule')}
                </span>
            </span>
        </>
    )
}

function TrackPicture() {
    const t = useTranslations('public.how')
    const rows: [string, string, string][] = [
        ['Atlas Logiciel', t('statusOpened'), 'bg-ok-bg text-ok-fg'],
        ['Novapay Systems', t('statusSent'), 'bg-fill text-ink-2'],
        ['Medina Data', t('statusFollowUp'), 'bg-warn-bg text-warn-fg'],
        ['Société Exemple', t('statusReply'), 'bg-violet-soft text-violet-hover'],
    ]
    return (
        <>
            {rows.map(([n, s, c]) => (
                <span key={n} className="flex items-center gap-3 border-b border-line-soft py-2 last:border-0">
                    <CompanyBadge company={n} size={34} />
                    <b className="text-[14px] me-auto">{n}</b>
                    <span className={cn('rounded-full px-2.5 py-1 text-[12.5px] font-bold', c)}>{s}</span>
                </span>
            ))}
        </>
    )
}
