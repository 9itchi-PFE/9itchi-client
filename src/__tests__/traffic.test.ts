import { describe, expect, it } from 'vitest'
import { trafficUrl } from '@/lib/traffic'

describe('trafficUrl', () => {
    it('keeps an https share link', () => {
        expect(trafficUrl(' https://cloud.umami.is/share/abc ')).toBe('https://cloud.umami.is/share/abc')
    })

    it('hides the section without a link, or with one that is not https', () => {
        expect(trafficUrl(undefined)).toBeUndefined()
        expect(trafficUrl('')).toBeUndefined()
        expect(trafficUrl('http://cloud.umami.is/share/abc')).toBeUndefined()
        expect(trafficUrl('javascript:alert(1)')).toBeUndefined()
        expect(trafficUrl('not a link')).toBeUndefined()
    })
})
