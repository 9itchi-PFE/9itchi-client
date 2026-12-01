'use client'

import { useTranslations } from 'next-intl'
import { Field } from '@/components/ui/Field'
import { cn } from '@/lib/cn'

// AdminSearch is the search bar of an admin list: what the admin types, and a hint of what it looks in.
export default function AdminSearch({
    value,
    onChange,
    hint,
    className,
}: {
    value: string
    onChange: (value: string) => void
    hint: string
    className?: string
}) {
    const t = useTranslations('admin')
    return (
        <div className={cn('w-full sm:w-[340px]', className)}>
            <Field type="search" label={t('search')} placeholder={hint} maxLength={100} value={value} onChange={(e) => onChange(e.target.value)} />
        </div>
    )
}
