import { mount } from '@vue/test-utils'
import { renderToString } from 'vue/server-renderer'
import { createSSRApp, h } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ANNOTATE_PATHS } from '@ispa-tech/element-core'
import { ITextEffect, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const mountEffect = (props: Record<string, unknown> = {}) =>
  mount(ITextEffect, { props: { text: 'Build sites that feel alive', ...props }, attachTo: document.body, global: { plugins: [IspaElement] } })

const serverHtml = (props: Record<string, unknown>) => {
  const app = createSSRApp({ render: () => h(ITextEffect, props) })
  app.use(IspaElement)
  return renderToString(app)
}

describe('ITextEffect annotate', () => {
  const annotate = (props: Record<string, unknown> = {}) => mountEffect({ effect: 'annotate', text: 'Read this', ...props })

  it('keeps the text as one plain text node and adds a decorative svg after it', () => {
    const w = annotate()
    const span = w.get('[data-mark]')
    expect(span.classes()).toEqual(expect.arrayContaining(['relative', 'inline']))
    expect(span.element.firstChild?.nodeType).toBe(Node.TEXT_NODE)
    expect(span.element.firstChild?.textContent).toBe('Read this')
    const svg = w.get('svg')
    expect(svg.attributes('aria-hidden')).toBe('true')
    expect(svg.attributes('preserveAspectRatio')).toBe('none')
    expect(w.text()).toBe('Read this')
  })

  it('draws the underline in the primary colour by default, with a non-scaling stroke', () => {
    const w = annotate()
    expect(w.get('[data-mark]').attributes('data-mark')).toBe('underline')
    expect(w.get('svg').classes()).toContain('text-primary-mark')
    const path = w.get('path')
    expect(path.attributes('d')).toBe(ANNOTATE_PATHS.underline)
    expect(path.attributes('vector-effect')).toBe('non-scaling-stroke')
  })

  it('draws each mark and each colour', () => {
    for (const mark of ['underline', 'circle', 'box', 'highlight']) expect(annotate({ mark }).get('path').attributes('d')).toBe((ANNOTATE_PATHS as Record<string, string>)[mark])
    expect(annotate({ color: 'warning' }).get('svg').classes()).toContain('text-warning-mark')
    expect(annotate({ color: 'danger' }).get('svg').classes()).toContain('text-danger-mark')
    expect(annotate({ color: 'nope' }).get('svg').classes()).toContain('text-primary-mark')
    expect(annotate({ mark: 'nope' }).get('[data-mark]').attributes('data-mark')).toBe('underline')
  })

  it('highlight is a filled band behind the text; the others are strokes', () => {
    const band = annotate({ mark: 'highlight' })
    expect(band.get('svg').classes()).toContain('-z-10')
    expect(band.get('path').classes()).toEqual(expect.arrayContaining(['stroke-none', 'fill-primary-soft']))
    const stroke = annotate({ mark: 'circle' })
    expect(stroke.get('svg').classes()).not.toContain('-z-10')
    expect(stroke.get('path').classes()).toContain('fill-none')
  })

  it('opens a clip to draw the mark: the waiting clip exists only behind expressive and the pending state', () => {
    for (const mark of ['underline', 'highlight']) {
      const classes = annotate({ mark }).get('svg').classes()
      expect(classes).toContain('expressive:group-data-[reveal=pending]:[clip-path:inset(-1em_100%_-1em_-1em)]')
      expect(classes.filter((c) => c.includes('clip-path') && !c.startsWith('expressive:'))).toEqual([])
    }
  })

  it('has the whole text in the server HTML', async () => {
    for (const mark of ['underline', 'circle', 'box', 'highlight']) {
      const html = await serverHtml({ effect: 'annotate', text: 'Read this', mark })
      expect(html.replace(/<svg.*<\/svg>/, '').replace(/<[^>]+>/g, '')).toContain('Read this')
    }
  })

  it('escapes markup in the text', () => {
    expect(annotate({ text: '<b>x</b> & y' }).get('[data-mark]').element.firstChild?.textContent).toBe('<b>x</b> & y')
  })
})

describe('ITextEffect', () => {
  it('has the whole text in the server HTML for every effect, never hidden by a bare class', async () => {
    const text = 'Build sites that feel alive'
    for (const effect of ['mask', 'words', 'highlight', 'rotate']) {
      const html = await serverHtml({ text: effect === 'rotate' ? 'Build {word} sites' : text, effect, words: ['fast', 'calm'] })
      const plain = html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
      expect(plain, effect).toContain(effect === 'rotate' ? 'Build fast sites' : text)
      const classes = [...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1]!.split(/\s+/))
      expect(classes.filter((c) => ['opacity-0', 'invisible', 'hidden', 'translate-y-full', 'scale-x-0'].includes(c)), effect).toEqual([])
    }
  })

  it('words wraps every word and keeps the spaces as text', () => {
    const w = mountEffect()
    expect(w.findAll('[data-part="word"]').map((n) => n.text())).toEqual(['Build', 'sites', 'that', 'feel', 'alive'])
    expect(w.text()).toBe('Build sites that feel alive')
    expect(w.findAll('[data-part="word"]')[2]!.attributes('style')).toContain('--d: 120ms')
  })

  it('caps the stagger at the twelfth word', () => {
    const w = mountEffect({ text: Array.from({ length: 20 }, (_, i) => `w${i}`).join(' ') })
    expect(w.findAll('[data-part="word"]')[19]!.attributes('style')).toContain('--d: 660ms')
  })

  it('mask makes one clipped line for each line of text', () => {
    const w = mountEffect({ effect: 'mask', text: 'First line\nSecond line' })
    expect(w.findAll('[data-part="line"]').map((n) => n.text())).toEqual(['First line', 'Second line'])
  })

  it('highlight marks the text', () => {
    const w = mountEffect({ effect: 'highlight' })
    expect(w.get('mark').text()).toBe('Build sites that feel alive')
  })

  it('empty text renders an empty element without throwing', () => {
    expect(mountEffect({ text: '' }).text()).toBe('')
    expect(mountEffect({ text: 'Hello' }).text()).toBe('Hello')
  })

  it('escapes markup characters', () => {
    const w = mountEffect({ text: '<b>x</b> & y' })
    expect(w.find('b').exists()).toBe(false)
    expect(w.text()).toBe('<b>x</b> & y')
  })

  it('as sets the tag of the root', () => {
    expect(mountEffect({ as: 'h1' }).element.tagName).toBe('H1')
    expect(mountEffect().element.tagName).toBe('SPAN')
  })

  it('rotate shows the first keyword and puts the sentence around it', () => {
    const w = mountEffect({ effect: 'rotate', text: 'Sites that feel {word}', words: ['alive', 'calm'] })
    expect(w.get('[data-part="rotating-word"]').text()).toBe('alive')
    expect(w.text()).toContain('Sites that feel alive')
    expect(mountEffect({ effect: 'rotate', text: 'We build', words: ['fast'] }).text()).toBe('We build fast')
  })

  it('rotate without autoplay has no control, no hidden list and a readable word', () => {
    const w = mountEffect({ effect: 'rotate', text: '{word}', words: ['a', 'b'] })
    expect(w.find('button').exists()).toBe(false)
    expect(w.find('[data-part="list"]').exists()).toBe(false)
    expect(w.get('[data-part="rotating-word"]').attributes('aria-hidden')).toBeUndefined()
  })

  it('rotate with autoplay keeps all keywords for assistive technology and has a pause button', async () => {
    vi.useFakeTimers()
    const w = mountEffect({ effect: 'rotate', text: 'Sites that feel {word}', words: ['alive', 'calm', 'fast'], autoplay: true, interval: 1000 })
    expect(w.get('[data-part="list"]').classes()).toContain('sr-only')
    expect(w.get('[data-part="list"]').text()).toBe('alive, calm, fast')
    expect(w.get('[data-part="rotating-word"]').attributes('aria-hidden')).toBe('true')
    await vi.advanceTimersByTimeAsync(1000)
    expect(w.get('[data-part="rotating-word"]').text()).toBe('calm')
    const button = w.get('button')
    expect(button.attributes('aria-pressed')).toBe('false')
    expect(button.attributes('aria-label')).toBe('Pause the rotating word')
    await button.trigger('click')
    expect(button.attributes('aria-pressed')).toBe('true')
    await vi.advanceTimersByTimeAsync(3000)
    expect(w.get('[data-part="rotating-word"]').text()).toBe('calm')
    await button.trigger('click')
    await vi.advanceTimersByTimeAsync(1000)
    expect(w.get('[data-part="rotating-word"]').text()).toBe('fast')
  })

  it('an element below the fold waits as pending and is revealed on scroll; one on screen is not hidden', async () => {
    let fire: (entries: unknown[]) => void = () => {}
    vi.stubGlobal('IntersectionObserver', class { constructor(cb: (e: unknown[]) => void) { fire = cb } observe() {} disconnect() {} })
    const below = mountEffect()
    expect(below.attributes('data-reveal')).toBe('pending')
    fire([{ isIntersecting: true, intersectionRatio: 1 }])
    await below.vm.$nextTick()
    expect(below.attributes('data-reveal')).toBeUndefined()
    expect(below.attributes('data-revealed')).toBe('')
    below.unmount()

    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ top: 10, bottom: 50, left: 0, right: 200 } as DOMRect)
    const onScreen = mountEffect()
    expect(onScreen.attributes('data-reveal')).toBeUndefined()
    expect(onScreen.attributes('data-revealed')).toBe('')
  })

  it('every effect class is behind the expressive variant', () => {
    const html = mountEffect().html()
    const classes = [...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1]!.split(/\s+/))
    expect(classes.filter((c) => /(^|:)(translate|opacity|scale|transition|duration|delay)/.test(c) && !c.startsWith('expressive:'))).toEqual([])
  })

  it('text-effect matches its contract', () => {
    expectContract(ITextEffect, 'text-effect')
  })
})

describe('ITextEffect: guards', () => {
  it('draws no pause button for one word, and takes no script tag', () => {
    const one = mount(ITextEffect, { props: { effect: 'rotate', text: 'Feel {word}', words: ['alive'], autoplay: true }, global: { plugins: [IspaElement] } })
    expect(one.find('[data-part="control"]').exists()).toBe(false)
    expect(one.get('[data-part="rotating-word"]').attributes('aria-hidden')).toBeUndefined()
    expect(mount(ITextEffect, { props: { as: 'script', text: 'x' }, global: { plugins: [IspaElement] } }).element.tagName).toBe('SPAN')
  })

  it('reserves the width of the longest rotating word without adding text to the sentence', () => {
    const w = mountEffect({ effect: 'rotate', text: 'We {word}', words: ['ship', 'celebrate'], autoplay: true })
    const sizers = w.findAll('[data-part="sizer"]')
    expect(sizers.map((s) => s.attributes('data-word'))).toEqual(['ship', 'celebrate'])
    expect(sizers.every((s) => s.text() === '' && s.classes().includes('invisible'))).toBe(true)
    expect(w.get('[data-part="rotating-word"]').text()).toBe('ship')
  })
})
