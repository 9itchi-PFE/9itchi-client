import { useEffect, useState } from 'react'

// fold is text in lower case without accents, for the admin searches: « societe » finds « Société ».
export function fold(text: string): string {
    return text
        .normalize('NFD')
        .replace(/\p{Mn}/gu, '')
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean)
        .join(' ')
}

// matches is whether any of the texts contains the search ('' matches everything), case and accents aside.
export function matches(search: string, ...texts: (string | null | undefined)[]): boolean {
    const q = fold(search)
    return !q || texts.some((t) => !!t && fold(t).includes(q))
}

// useDebounced is value once it has not changed for ms: a list is asked for once the admin stops typing.
export function useDebounced<T>(value: T, ms = 300): T {
    const [settled, setSettled] = useState(value)
    useEffect(() => {
        const id = setTimeout(() => setSettled(value), ms)
        return () => clearTimeout(id)
    }, [value, ms])
    return settled
}
