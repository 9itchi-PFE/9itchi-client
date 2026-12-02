import Link from 'next/link'
import { CompanyBadge } from '@/components/jobs/OfferCard'
import { cn } from '@/lib/cn'
import type { PublicFacet } from '@/types/job'

// The tints of the PFE book tiles, one after the other.
const TINTS = ['bg-lime', 'bg-[#EEEBFF]', 'bg-[#FFE9D6]', 'bg-[#DDF4FF]']

// CityCard is a city among those with the most offers (the cities page, the home page): its rank, its name, a line
// of counts and a call to see its offers; the first one is the dark card.
export function CityCard({ city, rank, detail, cta }: { city: PublicFacet; rank: number; detail: string; cta: string }) {
    const first = rank === 1
    return (
        <Link
            href={`/offres/ville/${city.slug}`}
            className={cn(
                'flex h-full flex-col gap-3 rounded-[18px] border p-5 no-underline',
                first ? 'border-ink bg-ink text-white hover:text-white' : 'border-line-soft bg-white text-ink hover:border-ink',
            )}
        >
            <span className={cn('font-mono text-xs', first ? 'text-lime' : 'text-ink-3')}>N°{rank}</span>
            <b className="font-display text-[28px] leading-none">{city.name}</b>
            <span className="text-[14px] opacity-80">{detail}</span>
            <span className={cn('mt-1 text-[13.5px] font-semibold', first ? 'text-lime' : 'text-violet')}>
                {cta} <span className="inline-block rtl:-scale-x-100">→</span>
            </span>
        </Link>
    )
}

// BookTile is a company with a PFE book (the companies page, the home page): a tinted band with its logo and a
// blurred book page, then its name and how many topics its book holds.
export function BookTile({ company, index, detail }: { company: PublicFacet; index: number; detail: string }) {
    return (
        <Link
            href={`/offres/entreprise/${company.slug}`}
            className="flex h-full flex-col overflow-hidden rounded-[18px] border border-line-soft bg-white text-ink no-underline hover:border-ink"
        >
            <span className={cn('relative flex h-[130px] items-end p-4', TINTS[index % TINTS.length])}>
                <span
                    aria-hidden
                    className="absolute end-4 top-4 flex h-[100px] w-[76px] flex-col gap-1.5 rounded-md bg-white p-2.5 shadow-[4px_4px_0_theme(colors.ink)] blur-[1.5px]"
                >
                    <span className="h-3 rounded-sm bg-ink" />
                    <span className="h-1 bg-line-strong" />
                    <span className="h-1 w-3/4 bg-line-strong" />
                    <span className="mt-1 h-8 bg-[#EEEBFF]" />
                </span>
                <CompanyBadge company={company.name} size={52} />
            </span>
            <span className="flex flex-col gap-1 p-4">
                <b className="text-[17px]">{company.name}</b>
                <span className="text-[13.5px] text-ink-3">{detail}</span>
            </span>
        </Link>
    )
}
