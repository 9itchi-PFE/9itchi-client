import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import CvPreview from '@/components/resume/CvPreview'
import { autoClick, buildUiStrings, resetAutoEvents, setUiStrings } from '@/lib/track'
import { emptyContent } from '@/types/resume'
import fr from '../../messages/fr.json'

// A very small DOM over real rendered markup: enough for closest / querySelector / dataset / textContent.
type N = { tag: string; attrs: Record<string, string>; children: (N | string)[]; parent?: N }
const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const VOID = new Set(['input', 'img', 'br', 'hr', 'meta', 'link'])

function parse(html: string): N {
    const root: N = { tag: 'root', attrs: {}, children: [] }
    let cur = root
    const re = /<!--[\s\S]*?-->|<\/([a-zA-Z0-9]+)>|<([a-zA-Z0-9]+)((?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*\/?>|([^<]+)/g
    for (const m of html.matchAll(re)) {
        if (m[1]) cur = cur.parent ?? root
        else if (m[2]) {
            const attrs: Record<string, string> = {}
            for (const a of m[3].matchAll(/\s+([^\s=>/]+)(?:="([^"]*)")?/g)) attrs[a[1]] = decode(a[2] ?? '')
            const node: N = { tag: m[2].toLowerCase(), attrs, children: [], parent: cur }
            cur.children.push(node)
            if (!VOID.has(node.tag)) cur = node
        } else if (m[4] !== undefined) cur.children.push(decode(m[4]))
    }
    return root
}

const matches = (n: N, sel: string) =>
    sel.split(',').some((part) => {
        const m = /^\s*([a-z]*)((?:\[[^\]]+\])*)\s*$/.exec(part)
        if (!m || (m[1] && m[1] !== n.tag)) return false
        return [...m[2].matchAll(/\[([^\]=]+)(?:="([^"]*)")?\]/g)].every(([, k, v]) => (v === undefined ? k in n.attrs : n.attrs[k] === v))
    })
const text = (n: N): string => n.children.map((c) => (typeof c === 'string' ? c : text(c))).join('')
const all = (n: N): N[] => n.children.flatMap((c) => (typeof c === 'string' ? [] : [c, ...all(c)]))

const wrap = (n: N) =>
    ({
        tagName: n.tag.toUpperCase(),
        dataset: Object.fromEntries(Object.entries(n.attrs).filter(([k]) => k.startsWith('data-')).map(([k, v]) => [k.slice(5).replace(/-(\w)/g, (_, c: string) => c.toUpperCase()), v])),
        getAttribute: (k: string) => n.attrs[k] ?? null,
        textContent: text(n),
        closest: (sel: string): unknown => {
            for (let x: N | undefined = n; x && x.tag !== 'root'; x = x.parent) if (matches(x, sel)) return wrap(x)
            return null
        },
        querySelector: (sel: string) => {
            const f = all(n).find((c) => matches(c, sel))
            return f ? wrap(f) : null
        },
    }) as unknown as Element

const SECRET_NAME = 'Jane Secretan'
const SECRET_SKILL = 'Kubernetes-Zulu'
const SECRET_COMPANY = 'Acme Quasar Corp'
const SECRETS = [SECRET_NAME, SECRET_SKILL, SECRET_COMPANY, 'Rue Secrete', 'Topic about Zorglub']

// Renders the markup, clicks its first <button>, and returns what went to Umami.
function clickIn(markup: string, page: string) {
    const track = vi.fn()
    ;(globalThis as unknown as { umami: unknown }).umami = { track }
    resetAutoEvents()
    const root = parse(markup)
    const button = all(root).find((n) => n.tag === 'button')!
    autoClick(wrap(button), page, 'https://9itchi-pfe.com', 1_000_000)
    return track.mock.calls
}

const cv = { ...emptyContent(), contact: { ...emptyContent().contact, name: SECRET_NAME, location: 'Rue Secrete' } }

describe('no person text ever reaches Umami', () => {
    beforeEach(() => setUiStrings(buildUiStrings({ ok: 'Enregistrer', ask: 'Postuler chez {company}', long: 'Choisir ce modèle pour mon CV maintenant et le garder' })))
    afterEach(() => {
        delete (globalThis as unknown as { umami?: unknown }).umami
        setUiStrings(new Set())
    })
    const sent = (calls: unknown[]) => JSON.stringify(calls)

    it('a template card wrapping a real CV preview, with or without its label', () => {
        const preview = <CvPreview content={cv} layout="classic" language="en" />
        const labelled = renderToStaticMarkup(<button data-track-label="template_pick">{preview}</button>)
        expect(labelled).toContain(SECRET_NAME)
        expect(clickIn(labelled, '/jobs')).toEqual([['button_click', { page: '/jobs', label: 'template_pick' }]])
        const bare = renderToStaticMarkup(<button>{preview}<strong>Enregistrer</strong></button>)
        const calls = clickIn(bare, '/jobs')
        expect(calls).toEqual([['button_click', { page: '/jobs', label: 'unlabelled' }]])
        for (const s of SECRETS) expect(sent(calls)).not.toContain(s)
    })

    it('a skill chip, an offer card button and a topic button', () => {
        const markups = [
            renderToStaticMarkup(<button aria-pressed>✓ {SECRET_SKILL}</button>),
            renderToStaticMarkup(
                <button aria-pressed={false}>
                    <span>{SECRET_COMPANY}</span>
                    <span>Topic about Zorglub</span>
                </button>,
            ),
            renderToStaticMarkup(<button aria-label={`Save ${SECRET_COMPANY}`}>★</button>),
            renderToStaticMarkup(<button aria-label={`Postuler chez ${SECRET_COMPANY}`}>Postuler chez {SECRET_COMPANY}</button>),
        ]
        const calls = markups.flatMap((m) => clickIn(m, '/jobs'))
        expect(calls).toHaveLength(4)
        expect(calls.every((c) => c[1].label === 'unlabelled')).toBe(true)
        for (const s of SECRETS) expect(sent(calls)).not.toContain(s)
    })

    it('a button whose text is exactly an interface string keeps it, a placeholder message never matches', () => {
        expect(clickIn(renderToStaticMarkup(<button>  Enregistrer </button>), '/jobs')).toEqual([['button_click', { page: '/jobs', label: 'Enregistrer' }]])
        expect(clickIn(renderToStaticMarkup(<button>Choisir ce modèle pour mon CV maintenant et le garder</button>), '/jobs')[0][1].label).toBe('Choisir ce modèle pour mon CV maintenant')
        expect(clickIn(renderToStaticMarkup(<button>Postuler chez {SECRET_COMPANY}</button>), '/jobs')[0][1].label).toBe('unlabelled')
        expect(clickIn(renderToStaticMarkup(<button>Postuler chez {'{company}'}</button>), '/jobs')[0][1].label).toBe('unlabelled')
    })

    it('counts nothing without a declared label on the pages that show people text', () => {
        const m = renderToStaticMarkup(<button>{SECRET_SKILL}</button>)
        for (const page of ['/preferences', '/resumes/templates', '/jobs/:id/apply', '/resumes/:id', '/support']) expect(clickIn(m, page)).toEqual([])
        const labelled = renderToStaticMarkup(<button data-track-label="pref_skill">{SECRET_SKILL}</button>)
        expect(clickIn(labelled, '/preferences')).toEqual([['button_click', { page: '/preferences', label: 'pref_skill' }]])
    })

    it('builds the interface strings from the real messages without any placeholder', () => {
        const set = buildUiStrings(fr)
        expect(set.size).toBeGreaterThan(500)
        expect([...set].some((s) => s.includes('{'))).toBe(false)
        expect(set.has('Confidentialité')).toBe(true)
    })
})
