import { describe, expect, it } from 'vitest'
import { embedFrameSrc, mapSearchLink, parseEmbed, youtubePoster } from '../src/embed.ts'

const embedOf = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`

describe('parseEmbed: YouTube', () => {
  const id = 'dQw4w9WgXcQ'
  it.each([
    ['a watch address', `https://www.youtube.com/watch?v=${id}`],
    ['a watch address with other parts', `https://www.youtube.com/watch?feature=share&v=${id}&t=42s&list=PL1`],
    ['a watch address without www', `https://youtube.com/watch?v=${id}`],
    ['a mobile address', `https://m.youtube.com/watch?v=${id}`],
    ['a music address', `https://music.youtube.com/watch?v=${id}`],
    ['a short address', `https://youtu.be/${id}`],
    ['a short address with a tracking part', `https://youtu.be/${id}?si=abc123&t=9`],
    ['a live address', `https://www.youtube.com/live/${id}`],
    ['a live address with a query', `https://www.youtube.com/live/${id}?feature=share`],
    ['a shorts address', `https://www.youtube.com/shorts/${id}`],
    ['an embed address', `https://www.youtube.com/embed/${id}`],
    ['an embed address with a query', `https://www.youtube.com/embed/${id}?rel=0&start=10`],
    ['a no-cookie embed address', `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`],
    ['an http address', `http://www.youtube.com/watch?v=${id}`],
    ['an address with spaces around it', `  https://youtu.be/${id}  `],
    ['an upper-case host', `https://WWW.YOUTUBE.COM/watch?v=${id}`],
  ])('reads %s', (_name, address) => {
    expect(parseEmbed(address)).toEqual({ provider: 'youtube', id, src: embedOf(id) })
  })

  it('keeps ids with a dash and an underscore', () => {
    expect(parseEmbed('https://youtu.be/a-b_C1d2E3f').id).toBe('a-b_C1d2E3f')
  })

  it('gives nothing for a YouTube address without a video', () => {
    for (const address of ['https://www.youtube.com/', 'https://www.youtube.com/@channel', 'https://www.youtube.com/watch', 'https://www.youtube.com/watch?v=', 'https://www.youtube.com/playlist?list=PL1', 'https://youtu.be/']) {
      expect(parseEmbed(address)).toEqual({ provider: 'other', src: '' })
    }
  })

  it('does not take a look-alike host for YouTube', () => {
    expect(parseEmbed('https://notyoutube.com/watch?v=dQw4w9WgXcQ')).toEqual({ provider: 'other', src: 'https://notyoutube.com/watch?v=dQw4w9WgXcQ' })
    expect(parseEmbed('https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ').provider).toBe('other')
  })
})

describe('parseEmbed: Vimeo', () => {
  it('reads the page address into the player address', () => {
    expect(parseEmbed('https://vimeo.com/76979871')).toEqual({ provider: 'other', id: '76979871', src: 'https://player.vimeo.com/video/76979871' })
    expect(parseEmbed('https://vimeo.com/channels/staffpicks/76979871').src).toBe('https://player.vimeo.com/video/76979871')
    expect(parseEmbed('https://player.vimeo.com/video/76979871?h=abc').src).toBe('https://player.vimeo.com/video/76979871')
  })
  it('gives nothing without a video id', () => {
    expect(parseEmbed('https://vimeo.com/')).toEqual({ provider: 'other', src: '' })
  })
})

describe('parseEmbed: maps and other pages', () => {
  it('keeps a Google Maps embed address as it is', () => {
    const src = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1d3724.2!2d105.8'
    expect(parseEmbed(src)).toEqual({ provider: 'map', src })
    const v1 = 'https://www.google.com/maps/embed/v1/place?key=K&q=Ha+Noi'
    expect(parseEmbed(v1)).toEqual({ provider: 'map', src: v1 })
    const old = 'https://maps.google.com/maps?q=Hue&output=embed'
    expect(parseEmbed(old)).toEqual({ provider: 'map', src: old })
  })

  it('a Google Maps page address that is not an embed is an ordinary https address', () => {
    expect(parseEmbed('https://www.google.com/maps/place/Hue').provider).toBe('other')
  })

  it('keeps any other https address as it is', () => {
    expect(parseEmbed('https://example.com/widget?a=1&b=2')).toEqual({ provider: 'other', src: 'https://example.com/widget?a=1&b=2' })
  })

  it('gives an empty src for every other scheme and for text that is not an address', () => {
    for (const address of ['http://example.com/page', 'javascript:alert(1)', 'data:text/html,<p>x</p>', 'ftp://example.com/a', '//example.com/a', '/relative/page', 'not an address', '']) {
      expect(parseEmbed(address)).toEqual({ provider: 'other', src: '' })
    }
  })
})

describe('embedFrameSrc, youtubePoster and mapSearchLink', () => {
  it('keeps the autoplay request only when the visitor pressed play', () => {
    const video = parseEmbed('https://youtu.be/dQw4w9WgXcQ')
    expect(embedFrameSrc(video, true)).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1')
    expect(embedFrameSrc(video, false)).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')
    const vimeo = parseEmbed('https://vimeo.com/76979871')
    expect(embedFrameSrc(vimeo, true)).toBe('https://player.vimeo.com/video/76979871?autoplay=1')
    expect(embedFrameSrc(vimeo, false)).toBe('https://player.vimeo.com/video/76979871')
    const page = parseEmbed('https://example.com/a')
    expect(embedFrameSrc(page, true)).toBe('https://example.com/a')
  })

  it('builds the poster address from the id', () => {
    expect(youtubePoster('dQw4w9WgXcQ')).toBe('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg')
  })

  it('links to the map search of the q parameter and to nothing without one', () => {
    expect(mapSearchLink('https://www.google.com/maps/embed/v1/place?key=K&q=Đào+tạo+Huế')).toBe('https://www.google.com/maps/search/?api=1&query=%C4%90%C3%A0o%20t%E1%BA%A1o%20Hu%E1%BA%BF')
    expect(mapSearchLink('https://www.google.com/maps/embed?pb=!1m18')).toBe('')
    expect(mapSearchLink('not an address')).toBe('')
  })
})
