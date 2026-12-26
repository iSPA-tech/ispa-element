export type EmbedProvider = 'youtube' | 'map' | 'other'
export type ParsedEmbed = { provider: EmbedProvider; src: string; id?: string }

const NOTHING: ParsedEmbed = { provider: 'other', src: '' }
const ID = /^[\w-]{6,20}$/
const onDomain = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`)

function youtubeId(url: URL): string {
  const host = url.hostname.toLowerCase()
  const parts = url.pathname.split('/').filter(Boolean)
  if (host === 'youtu.be') return parts[0] ?? ''
  if (parts[0] === 'watch') return url.searchParams.get('v') ?? ''
  // /live/<id>, /shorts/<id>, /embed/<id> and the old /v/<id>.
  return ['live', 'shorts', 'embed', 'v'].includes(parts[0] ?? '') ? (parts[1] ?? '') : ''
}

/**
 * Reads the address of a video, a map or any page into what an iframe may load.
 * - YouTube (`watch?v=`, `youtu.be/`, `/live/`, `/shorts/` and `/embed/` forms, also on http and on the m. and music.
 *   hosts) becomes the cookie-free embed address with `autoplay=1`; every other query part is dropped.
 * - A Vimeo page address (`vimeo.com/<id>`) becomes its player address, as `other`.
 * - A `google.com/maps/embed` address (or the older `maps?output=embed`) is the `map` provider and is kept as it is.
 * - Any other `https:` address is `other` and is kept as it is.
 * - Any other scheme, a YouTube or Vimeo address with no video id, and text that is not an address give an empty `src`:
 *   nothing should be rendered.
 */
export function parseEmbed(address: string): ParsedEmbed {
  const text = (address ?? '').trim()
  let url: URL
  try {
    url = new URL(text)
  } catch {
    return NOTHING
  }
  const web = url.protocol === 'https:' || url.protocol === 'http:'
  if (!web) return NOTHING
  const host = url.hostname.toLowerCase()

  if (host === 'youtu.be' || onDomain(host, 'youtube.com') || onDomain(host, 'youtube-nocookie.com')) {
    const id = youtubeId(url)
    return ID.test(id) ? { provider: 'youtube', id, src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1` } : NOTHING
  }
  if (onDomain(host, 'vimeo.com')) {
    const id = [...url.pathname.split('/')].reverse().find((part) => /^\d+$/.test(part)) ?? ''
    return id ? { provider: 'other', id, src: `https://player.vimeo.com/video/${id}` } : NOTHING
  }
  if (url.protocol !== 'https:') return NOTHING
  const map = host === 'google.com' || host === 'www.google.com' || host === 'maps.google.com'
  if (map && (url.pathname.startsWith('/maps/embed') || (url.pathname === '/maps' && url.searchParams.get('output') === 'embed'))) {
    return { provider: 'map', src: text }
  }
  return { provider: 'other', src: text }
}

/** The address an iframe loads. Without `play` the autoplay request of a video is removed. */
export function embedFrameSrc(embed: ParsedEmbed, play: boolean): string {
  if (embed.provider === 'youtube') return play ? embed.src : embed.src.replace('?autoplay=1', '')
  if (play && embed.src.startsWith('https://player.vimeo.com/video/')) return `${embed.src}?autoplay=1`
  return embed.src
}

/** The poster of a YouTube video: a plain image, with no script and no cookie. It is still a request to Google, so a facade shows it only when asked. */
export const youtubePoster = (id: string): string => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`

/** "Open in Google Maps" for an embed address that has a `q` parameter; an empty string when it has none. */
export function mapSearchLink(src: string): string {
  try {
    const q = new URL(src).searchParams.get('q')
    return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : ''
  } catch {
    return ''
  }
}
