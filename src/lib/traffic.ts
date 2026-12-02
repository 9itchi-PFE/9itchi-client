// trafficUrl keeps the Umami share link (public, read-only board shown in admin « Statistiques ») only when it is an
// https link; anything else, or nothing, hides the section.
export function trafficUrl(raw: string | undefined): string | undefined {
    if (!raw) return undefined
    try {
        const url = new URL(raw.trim())
        return url.protocol === 'https:' ? url.toString() : undefined
    } catch {
        return undefined
    }
}
