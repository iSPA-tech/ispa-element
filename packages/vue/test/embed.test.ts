import { mount } from '@vue/test-utils'
import { createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IEmbed, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const VIDEO = 'https://youtu.be/dQw4w9WgXcQ?si=abc'
const MAP = 'https://www.google.com/maps/embed/v1/place?key=K&q=Hue+Citadel'
const mounted: Array<{ unmount: () => void }> = []
const mountEmbed = (props: Record<string, unknown> = {}) => {
  const w = mount(IEmbed, { props: { src: VIDEO, title: 'Welcome film', ...props }, attachTo: document.body, global: { plugins: [IspaElement] } })
  mounted.push(w)
  return w
}
afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  vi.restoreAllMocks()
})

describe('IEmbed: video', () => {
  it('shows a poster and one button first and loads nothing from the player', () => {
    const w = mountEmbed({ youtubePoster: true })
    expect(w.find('iframe').exists()).toBe(false)
    expect(w.get('[data-part="poster"]').attributes('src')).toBe('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg')
    expect(w.get('[data-part="poster"]').attributes('alt')).toBe('')
    expect(w.get('[data-part="facade"]').text()).toBe('Play video: Welcome film')
  })

  it('without a script the facade is a link to the original address, and a button once the page runs', async () => {
    const html = await renderToString(createSSRApp({ render: () => h(IEmbed, { src: VIDEO, title: 'Film' }) }).use(IspaElement))
    expect(html).toContain(`href="${VIDEO}"`)
    expect(html).not.toContain('role="button"')
    expect(html).not.toContain('<iframe')
    const w = mountEmbed()
    await nextTick()
    expect(w.get('[data-part="facade"]').attributes('role')).toBe('button')
  })

  it('a click puts the frame in the same box, with a title and the autoplay request, and moves the focus into it', async () => {
    const w = mountEmbed()
    const box = w.get('[data-part="box"]').element
    await w.get('[data-part="facade"]').trigger('click')
    await nextTick()
    const frame = w.get('iframe')
    expect(w.get('[data-part="box"]').element).toBe(box)
    expect(w.find('[data-part="facade"]').exists()).toBe(false)
    expect(frame.attributes('src')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1')
    expect(frame.attributes('title')).toBe('Welcome film')
    expect(frame.attributes('allowfullscreen')).toBeDefined()
    expect(frame.attributes('referrerpolicy')).toBe('strict-origin-when-cross-origin')
    expect(document.activeElement).toBe(frame.element)
  })

  it('the click does not follow the link, and Space acts as a press', async () => {
    const w = mountEmbed()
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    w.get('[data-part="facade"]').element.dispatchEvent(click)
    expect(click.defaultPrevented).toBe(true)
    const again = mountEmbed()
    await again.get('[data-part="facade"]').trigger('keydown', { key: ' ' })
    await nextTick()
    expect(again.find('iframe').exists()).toBe(true)
  })

  it('every address form of the CMS helper reaches the same frame', async () => {
    for (const address of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=9', 'https://youtu.be/dQw4w9WgXcQ?si=1', 'https://www.youtube.com/live/dQw4w9WgXcQ?si=1', 'https://www.youtube.com/shorts/dQw4w9WgXcQ']) {
      const w = mountEmbed({ src: address })
      await w.get('[data-part="facade"]').trigger('click')
      await nextTick()
      expect(w.get('iframe').attributes('src')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1')
    }
  })

  it('without a facade the frame is written at once, lazy, with no autoplay request', () => {
    const w = mountEmbed({ facade: false })
    expect(w.find('[data-part="facade"]').exists()).toBe(false)
    expect(w.get('iframe').attributes('loading')).toBe('lazy')
    expect(w.get('iframe').attributes('src')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')
  })

  it('a Vimeo page address is a video: a facade first, then its player address', async () => {
    const w = mountEmbed({ src: 'https://vimeo.com/76979871' })
    expect(w.find('iframe').exists()).toBe(false)
    expect(w.get('[data-part="facade"]').text()).toBe('Play video: Welcome film')
    await w.get('[data-part="facade"]').trigger('click')
    await nextTick()
    expect(w.get('iframe').attributes('src')).toBe('https://player.vimeo.com/video/76979871?autoplay=1')
    expect(mountEmbed({ src: 'https://vimeo.com/76979871', facade: false }).get('iframe').attributes('src')).toBe('https://player.vimeo.com/video/76979871')
  })

  it('poster overrides the default poster', () => {
    expect(mountEmbed({ poster: '/cover.jpg' }).get('[data-part="poster"]').attributes('src')).toBe('/cover.jpg')
  })
})

describe('IEmbed: title', () => {
  it('falls back to the provider string and warns in development', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const video = mountEmbed({ title: '', facade: false })
    expect(video.get('iframe').attributes('title')).toBe('Video')
    expect(warn).toHaveBeenCalledTimes(1)
    expect(mountEmbed({ title: '', src: MAP, facade: false }).get('iframe').attributes('title')).toBe('Map')
    expect(mountEmbed({ title: '', src: 'https://example.com/widget' }).get('iframe').attributes('title')).toBe('Embedded content')
  })

  it('does not warn when the page gives a title', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mountEmbed()
    expect(warn).not.toHaveBeenCalled()
  })
})

describe('IEmbed: map', () => {
  it('shows a neutral panel and a show-map button, then the frame; the address is kept as it is', async () => {
    const w = mountEmbed({ src: MAP, title: 'Our campus' })
    expect(w.find('[data-part="poster"]').exists()).toBe(false)
    expect(w.get('[data-part="facade"]').text()).toBe('Show map: Our campus')
    await w.get('[data-part="facade"]').trigger('click')
    await nextTick()
    expect(w.get('iframe').attributes('src')).toBe(MAP)
    expect(w.get('iframe').attributes('title')).toBe('Our campus')
  })

  it('a plain link under the box opens the search of the q parameter, and is absent without one', () => {
    const w = mountEmbed({ src: MAP, title: 'Our campus' })
    const link = w.get('[data-part="map-link"]')
    expect(link.text()).toBe('Open in Google Maps')
    expect(link.attributes('href')).toBe('https://www.google.com/maps/search/?api=1&query=Hue%20Citadel')
    expect(link.attributes('rel')).toBe('noopener noreferrer')
    expect(mountEmbed({ src: 'https://www.google.com/maps/embed?pb=!1m18', title: 'Map' }).find('[data-part="map-link"]').exists()).toBe(false)
  })

  it('ratio auto takes the height in pixels', () => {
    const w = mountEmbed({ src: MAP, ratio: 'auto', height: 420 })
    expect(w.get('[data-part="box"]').attributes('style')).toContain('--embed-height: 420px')
    expect(w.get('[data-part="box"]').classes()).toContain('h-(--embed-height)')
  })
})

describe('IEmbed: other pages and bad addresses', () => {
  it('another https page has no facade by default and a lazy frame', () => {
    const w = mountEmbed({ src: 'https://example.com/widget?a=1', title: 'Widget' })
    expect(w.find('[data-part="facade"]').exists()).toBe(false)
    expect(w.get('iframe').attributes('src')).toBe('https://example.com/widget?a=1')
    expect(w.get('iframe').attributes('loading')).toBe('lazy')
  })

  it('facade on a page shows the show-content button', async () => {
    const w = mountEmbed({ src: 'https://example.com/widget', title: 'Widget', facade: true })
    expect(w.get('[data-part="facade"]').text()).toBe('Show content: Widget')
    await w.get('[data-part="facade"]').trigger('click')
    await nextTick()
    expect(w.get('iframe').attributes('src')).toBe('https://example.com/widget')
  })

  it('an address with another scheme renders nothing', () => {
    for (const src of ['javascript:alert(1)', 'http://example.com/a', 'data:text/html,x', 'not an address', '']) {
      const w = mountEmbed({ src })
      expect(w.find('iframe').exists()).toBe(false)
      expect(w.find('a').exists()).toBe(false)
    }
  })

  it('ratio picks the box class', () => {
    expect(mountEmbed({ ratio: '4/3' }).get('[data-part="box"]').classes()).toContain('aspect-4/3')
    expect(mountEmbed({ ratio: '1/1' }).get('[data-part="box"]').classes()).toContain('aspect-square')
    expect(mountEmbed().get('[data-part="box"]').classes()).toContain('aspect-video')
  })

  it('matches its contract', () => {
    expectContract(IEmbed, 'embed')
  })
})

describe('IEmbed: a new address', () => {
  it('goes back to the facade, and a Vimeo frame may autoplay', async () => {
    const w = mountEmbed()
    await w.get('[data-part="facade"]').trigger('click')
    await w.setProps({ src: 'https://vimeo.com/76979871' })
    expect(w.find('iframe').exists()).toBe(false)
    await w.get('[data-part="facade"]').trigger('click')
    expect(w.get('iframe').attributes('allow')).toContain('autoplay')
  })
})

describe('IEmbed: privacy and glyph', () => {
  it('fetches no YouTube picture unless asked', () => {
    const w = mountEmbed()
    expect(w.find('[data-part="poster"]').exists()).toBe(false)
    expect(w.html()).not.toContain('ytimg')
  })

  it('a page that is not a video gets an "open" glyph, not a play triangle', () => {
    expect(mountEmbed({ src: 'https://example.com/page', facade: true }).find('[data-part="open-icon"]').exists()).toBe(true)
    expect(mountEmbed().find('[data-part="open-icon"]').exists()).toBe(false)
  })
})
