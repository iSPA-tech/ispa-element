// Renders a block as Shopify would, for the tests and for the pages of the gate: the tags, filters and settings of a theme app extension that
// LiquidJS does not know. The values are those of a made-up store.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { Hash, Liquid, Tag, type Context, type Emitter, type TagToken, type Template, type TopLevelToken } from 'liquidjs'

// The time zone of the store. LiquidJS reads a date without one in the zone of the machine.
process.env.TZ = 'UTC'

const src = path.resolve(import.meta.dirname, '../src')
export type Json = Record<string, any>
const json = (file: string): Json => JSON.parse(readFileSync(path.join(src, file), 'utf8'))
const at = (texts: Json, key: string): unknown => key.split('.').reduce<any>((node, name) => node?.[name], texts)

export const schemaOf = (block: string): Json => JSON.parse(readFileSync(path.join(src, 'blocks', `${block}.liquid`), 'utf8').match(/\{% schema %\}([\s\S]*)\{% endschema %\}/)![1]!)

const escape = (text: unknown) => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const attributes = (hash: Json) => Object.entries(hash).filter(([, value]) => value !== null && value !== false && value !== undefined).map(([name, value]) => ` ${name}="${escape(value)}"`).join('')

const channels = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
const hex = (rgb: number[]) => `#${rgb.map((n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0')).join('')}`
const luminance = (color: string) => {
  const [r, g, b] = channels(color).map((n) => (n / 255 <= 0.03928 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

/** Named arguments of a filter arrive as pairs. */
const named = (args: unknown[]): Json => Object.fromEntries(args.filter((arg): arg is [string, unknown] => Array.isArray(arg)))

export interface Scene {
  settings?: Json
  /** What the page of the store knows: `product`, `cart`, `collection` and so on. `form` is the state of a form. */
  shop?: Json
  id?: string
  /** `en` or `vi`. */
  locale?: string
}

function engine(locale: string): Liquid {
  const texts = json(`locales/${locale === 'en' ? 'en.default' : locale}.json`)
  const liquid = new Liquid({ root: path.join(src, 'blocks'), partials: path.join(src, 'snippets'), extname: '.liquid', strictFilters: true })
  const images = new Map<string, Json>()

  liquid.registerFilter('t', (key: string, ...args) => {
    const values = named(args)
    let text = at(texts, key)
    if (text && typeof text === 'object') text = (text as Json)[new Intl.PluralRules(locale).select(Number(values.count))] ?? (text as Json).other
    if (typeof text !== 'string') throw new Error(`no text for ${key} in ${locale}`)
    return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, name: string) => escape(values[name]))
  })
  liquid.registerFilter('asset_url', (file: string) => `/shopify/assets/${file}`)
  liquid.registerFilter('image_url', (image: Json, ...args) => {
    const width = Math.min(named(args).width ?? image.width, image.width)
    const url = `${image.src}#${width}`
    images.set(url, { ...image, shown: width })
    return url
  })
  liquid.registerFilter('image_tag', (url: string, ...args) => {
    const image = images.get(url)!
    const { widths: _, preload: __, ...rest } = named(args)
    return `<img src="${escape(url)}"${attributes({ width: image.shown, height: Math.round((image.height * image.shown) / image.width), alt: image.alt ?? '', loading: 'lazy', ...rest })}>`
  })
  liquid.registerFilter('default_errors', () => '<div class="errors"><ul><li>Please try again.</li></ul></div>')
  liquid.registerFilter('md5', (text: string) => createHash('md5').update(String(text)).digest('hex'))
  liquid.registerFilter('money', (cents: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(cents) / 100))
  liquid.registerFilter('handleize', (text: string) => String(text).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))
  liquid.registerFilter('color_contrast', (one: string, other: string) => {
    const [dark, light] = [luminance(one), luminance(other)].sort((a, b) => a - b)
    return Math.round(((light! + 0.05) / (dark! + 0.05)) * 10) / 10
  })
  liquid.registerFilter('color_mix', (color: string, other: string, share: number) => hex(channels(color).map((n, i) => (n * share + channels(other)[i]! * (100 - share)) / 100)))
  liquid.registerFilter('color_modify', (color: string, _: string, alpha: number) => `rgba(${channels(color).join(', ')}, ${alpha})`)

  // The schema is for the theme editor, and the description of a snippet for its reader.
  for (const name of ['schema', 'doc'])
    liquid.registerTag(name, class extends Tag {
      constructor(token: TagToken, rest: TopLevelToken[], own: Liquid) {
        super(token, rest, own)
        while (rest.length) if ((rest.shift() as TagToken).name === `end${name}`) return
      }
      render() {}
    })
  liquid.registerTag('form', class extends Tag {
    kind: string
    hash: Hash
    body: Template[] = []
    constructor(token: TagToken, rest: TopLevelToken[], own: Liquid) {
      super(token, rest, own)
      const [kind, ...more] = token.args.split(',')
      this.kind = kind!.trim().replace(/['"]/g, '')
      this.hash = new Hash(more.join(','))
      while (rest.length) {
        const next = rest.shift()!
        if ((next as TagToken).name === 'endform') return
        this.body.push(own.parser.parseToken(next, rest))
      }
    }
    *render(context: Context, emitter: Emitter): Generator<unknown, void, any> {
      const hash = (yield this.hash.render(context)) as Json
      emitter.write(`<form method="post" action="/contact#${escape(hash.id ?? 'contact_form')}" accept-charset="UTF-8"${attributes(hash)}><input type="hidden" name="form_type" value="${this.kind}"><input type="hidden" name="utf8" value="✓">`)
      yield this.liquid.renderer.renderTemplates(this.body, context, emitter)
      emitter.write('</form>')
    }
  })
  return liquid
}

const engines = new Map<string, Liquid>()

/** The HTML of a block with its default settings, and the ones of the scene over them. */
export async function renderBlock(block: string, { settings = {}, shop = {}, id = 'AbC123', locale = 'en' }: Scene = {}): Promise<string> {
  const words = json(`locales/${locale === 'en' ? 'en.default' : locale}.schema.json`)
  const defaults = Object.fromEntries(
    (schemaOf(block).settings as Json[]).filter((setting) => setting.id).map((setting) => [setting.id, typeof setting.default === 'string' && setting.default.startsWith('t:') ? at(words, setting.default.slice(2)) : setting.default ?? null]),
  )
  if (!engines.has(locale)) engines.set(locale, engine(locale))
  const page = {
    request: { locale: { iso_code: locale }, page_type: 'product', origin: 'https://shop.example' },
    routes: { root_url: '/', cart_url: '/cart', all_products_collection_url: '/collections/all', collections_url: '/collections' },
    shop: { name: 'The Store', currency: 'USD', url: 'https://shop.example' },
    cart: { total_price: 0, item_count: 0, currency: { iso_code: 'USD' } },
    ...shop,
    block: { id, type: block, settings: { ...defaults, ...settings }, shopify_attributes: `data-shopify-editor-block="${escape(JSON.stringify({ id }))}"` },
  }
  return engines.get(locale)!.renderFile(block, page)
}
