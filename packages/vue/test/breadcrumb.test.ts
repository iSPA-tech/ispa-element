import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { IBreadcrumb, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const trail = [
  { label: 'Home', href: '/' },
  { label: 'Đào tạo', href: '/dao-tao' },
  { label: 'A very long course title that goes on and on' },
]
const mountCrumb = (props: Record<string, unknown> = {}) =>
  mount(IBreadcrumb, { props: { items: trail, ...props }, global: { plugins: [IspaElement] } })

describe('IBreadcrumb', () => {
  it('marks the last item aria-current and renders it as text', () => {
    const items = mountCrumb().findAll('li')
    expect(items).toHaveLength(3)
    const last = items[2]!
    expect(last.find('a').exists()).toBe(false)
    expect(last.get('[aria-current="page"]').text()).toContain('A very long course title')
  })

  it('renders links for items with an href and keeps Vietnamese labels verbatim', () => {
    const links = mountCrumb().findAll('a')
    expect(links.map((a) => a.attributes('href'))).toEqual(['/', '/dao-tao'])
    expect(links[1]!.text()).toBe('Đào tạo')
  })

  it('names the navigation from the string, and label overrides it', () => {
    expect(mountCrumb().get('nav').attributes('aria-label')).toBe('Breadcrumb')
    expect(mountCrumb({ label: 'Đường dẫn' }).get('nav').attributes('aria-label')).toBe('Đường dẫn')
  })

  it('draws a decorative separator, chevron or slash', () => {
    const chevron = mountCrumb()
    expect(chevron.findAll('[data-part="separator"]')).toHaveLength(2)
    expect(chevron.get('[data-part="separator"]').attributes('aria-hidden')).toBe('true')
    expect(chevron.find('[data-part="separator"] svg').exists()).toBe(true)
    expect(mountCrumb({ separator: 'slash' }).get('[data-part="separator"]').text()).toBe('/')
  })

  it('wraps and cuts long labels instead of scrolling', () => {
    const w = mountCrumb()
    expect(w.get('ol').classes()).toContain('flex-wrap')
    expect(w.findAll('li')[2]!.get('[aria-current]').classes()).toContain('truncate')
  })

  it('writes no JSON-LD unless asked', () => {
    expect(mountCrumb().find('script').exists()).toBe(false)
  })

  it('writes a BreadcrumbList with positions and absolute urls', () => {
    const script = mountCrumb({ jsonLd: true, baseUrl: 'https://example.com' }).get('script[type="application/ld+json"]')
    const data = JSON.parse(script.text())
    expect(data['@type']).toBe('BreadcrumbList')
    expect(data.itemListElement.map((i: { position: number }) => i.position)).toEqual([1, 2, 3])
    expect(data.itemListElement[1].item).toBe('https://example.com/dao-tao')
    expect(data.itemListElement[1].name).toBe('Đào tạo')
    expect(data.itemListElement[2].item).toBeUndefined()
  })

  it('escapes script-closing text and quotes in JSON-LD', () => {
    const w = mountCrumb({ jsonLd: true, items: [{ label: '</script><b>"x"', href: '/a' }] })
    const html = w.get('script').element.textContent ?? ''
    expect(html).not.toContain('</script>')
    expect(JSON.parse(html).itemListElement[0].name).toBe('</script><b>"x"')
  })

  it('breadcrumb matches its contract', () => {
    expectContract(IBreadcrumb, 'breadcrumb')
  })
})
