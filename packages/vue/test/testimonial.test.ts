import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ITestimonial, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const mountT = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) =>
  mount(ITestimonial, { props: { quote: 'It cut our reporting time in half.', author: 'Linh Trần', role: 'Head of operations, Acme', ...props }, slots, global: { plugins: [IspaElement] } })

const ld = (w: ReturnType<typeof mountT>) => w.find('script[type="application/ld+json"]')

describe('ITestimonial', () => {
  it('quote, author and role are in the markup as text', () => {
    const w = mountT()
    expect(w.text()).toContain('It cut our reporting time in half.')
    expect(w.text()).toContain('Linh Trần')
    expect(w.text()).toContain('Head of operations, Acme')
  })

  it('uses figure, blockquote and figcaption', () => {
    const w = mountT()
    expect(w.element.tagName).toBe('FIGURE')
    expect(w.find('blockquote p').text()).toBe('It cut our reporting time in half.')
    expect(w.find('figcaption').text()).toContain('Linh Trần')
  })

  it('the default slot replaces the quote text', () => {
    expect(mountT({}, { default: 'A <em>big</em> win' }).find('blockquote').html()).toContain('<em>big</em>')
  })

  it('avatar uses the image component with empty alt (decorative)', () => {
    const w = mountT({ avatar: '/linh.jpg' })
    const img = w.find('img')
    expect(img.attributes('src')).toBe('/linh.jpg')
    expect(img.attributes('alt')).toBe('')
    expect(mountT().find('img').exists()).toBe(false)
  })

  it('rating 0 renders no stars, a rating renders a read-only score', () => {
    expect(mountT({ rating: 0 }).find('[data-part="rating"]').exists()).toBe(false)
    const w = mountT({ rating: 4.5 })
    expect(w.find('[data-part="rating"]').exists()).toBe(true)
    expect(w.find('[data-part="rating"] [role="img"]').attributes('aria-label')).toContain('4.5')
  })

  it('a rating above 5 or below 0 is clamped', () => {
    expect(mountT({ rating: 9 }).find('[data-part="rating"] [role="img"]').attributes('aria-label')).toContain('5')
    expect(mountT({ rating: -2 }).find('[data-part="rating"]').exists()).toBe(false)
  })

  it('jsonLd without itemReviewed or without a rating renders nothing', () => {
    expect(ld(mountT({ jsonLd: true, rating: 5 })).exists()).toBe(false)
    expect(ld(mountT({ jsonLd: true, itemReviewed: { name: 'Acme' } })).exists()).toBe(false)
    expect(ld(mountT({ itemReviewed: { name: 'Acme' }, rating: 5 })).exists()).toBe(false)
  })

  it('jsonLd with all three renders a Review', () => {
    const data = JSON.parse(ld(mountT({ jsonLd: true, rating: 4, itemReviewed: { name: 'Acme Cloud', type: 'SoftwareApplication' } })).text())
    expect(data['@type']).toBe('Review')
    expect(data.reviewBody).toBe('It cut our reporting time in half.')
    expect(data.author).toEqual({ '@type': 'Person', name: 'Linh Trần' })
    expect(data.reviewRating).toEqual({ '@type': 'Rating', ratingValue: 4, bestRating: 5 })
    expect(data.itemReviewed).toEqual({ '@type': 'SoftwareApplication', name: 'Acme Cloud' })
    expect(JSON.parse(ld(mountT({ jsonLd: true, rating: 4, itemReviewed: { name: 'Acme' } })).text()).itemReviewed['@type']).toBe('Organization')
  })

  it('escapes </script> in the structured data', () => {
    const w = mountT({ quote: '</script><img src=x>', jsonLd: true, rating: 5, itemReviewed: { name: 'A' } })
    expect(ld(w).element.textContent).not.toContain('</script>')
    expect(JSON.parse(ld(w).text()).reviewBody).toBe('</script><img src=x>')
  })

  it('matches its contract', () => {
    expectContract(ITestimonial, 'testimonial')
  })

  it('keeps the author beside a 40px avatar: the wrapper holds the size, not the full-width image root', () => {
    const w = mountT({ avatar: '/linh.jpg', rating: 4.5 })
    expect(w.get('[data-part="author"]').text()).toBe('Linh Trần')
    const box = w.get('[data-part="avatar"]')
    expect(box.classes()).toEqual(expect.arrayContaining(['size-10', 'shrink-0', 'overflow-hidden']))
    expect(box.get('.i-image').classes()).not.toContain('size-10')
    expect(w.get('[data-part="score"]').text()).toBe('4.5')
  })
})
