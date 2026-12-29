// An in-memory stand-in for a backend: seeded data, latency and a failure switch. No network and no framework.
// A reload of the page brings the seed back.
import {
  LOW_STOCK,
  MESSAGES,
  PAGE_SIZE,
  type Activity,
  type Category,
  type Dashboard,
  type ListQuery,
  type ListResult,
  type Product,
  type ProductInput,
  type SimulateMode,
  type Status,
} from './domain'

/** The server refused the values of some fields. */
export class FieldError extends Error {
  readonly fields: Partial<Record<keyof ProductInput, string>>
  constructor(fields: Partial<Record<keyof ProductInput, string>>) {
    super('Refused')
    this.fields = fields
  }
}

export type CallKind = 'list' | 'get' | 'dashboard' | 'skuTaken' | 'create' | 'update' | 'remove'

const ADJECTIVES = ['Amber', 'Birch', 'Cedar', 'Delta', 'Echo', 'Flint', 'Glade', 'Harbor']
const NOUNS: Array<[string, Category]> = [
  ['Speaker', 'audio'],
  ['Headset', 'audio'],
  ['Watch', 'wearables'],
  ['Band', 'wearables'],
  ['Lamp', 'home'],
  ['Desk', 'office'],
]
const STATUSES: Status[] = ['active', 'active', 'draft', 'active', 'archived']

export function seedProducts(): Product[] {
  return Array.from({ length: 47 }, (_, i) => {
    const [noun, category] = NOUNS[i % NOUNS.length]!
    return {
      id: `p${i + 1}`,
      name: `${ADJECTIVES[i % ADJECTIVES.length]} ${noun} ${i + 1}`,
      sku: `${category.slice(0, 3).toUpperCase()}-${1001 + i}`,
      category,
      price: 9 + ((i * 17) % 190),
      stock: (i * 13) % 80,
      status: STATUSES[i % STATUSES.length]!,
      description: `Sample product ${i + 1}.`,
      updatedAt: new Date(Date.UTC(2026, 10, 1 + (i % 28))).toISOString(),
    }
  })
}

export function createFakeApi(options: { delay?: number; slowDelay?: number; mode?: SimulateMode } = {}) {
  let products = seedProducts()
  let nextId = products.length + 1
  let activity: Activity[] = products.slice(0, 5).map((p, i): Activity => ({ id: i + 1, kind: 'updated', text: `${p.name} was updated`, at: p.updatedAt })).reverse()
  let mode: SimulateMode = options.mode ?? 'normal'
  const listeners = new Set<(mode: SimulateMode) => void>()
  const held: Partial<Record<CallKind, number>> = {}
  /** Every request so far. The browser tests count them. */
  const calls: Array<{ kind: CallKind; detail?: unknown }> = []

  /** Waits like a network call, then fails when the failure switch says so. */
  async function request(kind: CallKind, detail?: unknown) {
    calls.push({ kind, detail })
    const current = mode
    const delay = held[kind] ?? (current === 'slow' ? (options.slowDelay ?? 1500) : (options.delay ?? 150))
    delete held[kind]
    await new Promise((resolve) => setTimeout(resolve, delay))
    const writes = kind === 'create' || kind === 'update' || kind === 'remove'
    if (current === (writes ? 'fail-save' : 'fail-read')) throw new Error('Simulated server failure')
  }

  const log = (kind: Activity['kind'], text: string) => {
    activity = [{ id: activity.reduce((max, a) => Math.max(max, a.id), 0) + 1, kind, text, at: new Date().toISOString() }, ...activity].slice(0, 8)
  }

  /** Checks and cleans the values as a server would. */
  function accept(input: ProductInput, id: string | null): Omit<Product, 'id' | 'updatedAt'> {
    const sku = input.sku.trim().toUpperCase()
    const fields: Partial<Record<keyof ProductInput, string>> = {}
    if (products.some((p) => p.id !== id && p.sku === sku)) fields.sku = MESSAGES.skuTaken
    if (input.status === 'active' && !input.price) fields.price = MESSAGES.priceForActive
    if (Object.keys(fields).length) throw new FieldError(fields)
    return { ...input, name: input.name.trim(), sku, category: input.category!, price: input.price!, stock: input.stock! }
  }

  return {
    calls,
    get mode() {
      return mode
    },
    setMode(next: SimulateMode) {
      mode = next
      listeners.forEach((listener) => listener(next))
    },
    subscribe(listener: (mode: SimulateMode) => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    /** Holds back the next request of this kind, so a test can let a later one overtake it. */
    delayNext(kind: CallKind, ms: number) {
      held[kind] = ms
    },

    async list(query: ListQuery): Promise<ListResult> {
      await request('list', { ...query })
      if (mode === 'empty') return { rows: [], total: 0 }
      const q = query.q.trim().toLowerCase()
      const found = products.filter(
        (p) =>
          (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)) &&
          (!query.category || p.category === query.category) &&
          (!query.status || p.status === query.status),
      )
      if (query.sort) {
        const key = query.sort
        const sign = query.order === 'descend' ? -1 : 1
        found.sort((a, b) => sign * (key === 'name' ? a.name.localeCompare(b.name, 'en', { numeric: true }) : a[key] - b[key]))
      }
      const start = (query.page - 1) * PAGE_SIZE
      return { rows: found.slice(start, start + PAGE_SIZE).map((p) => ({ ...p })), total: found.length }
    },
    /** `null` when there is no such product. */
    async get(id: string): Promise<Product | null> {
      await request('get', id)
      const product = products.find((p) => p.id === id)
      return product ? { ...product } : null
    },
    async dashboard(): Promise<Dashboard> {
      await request('dashboard')
      const all = mode === 'empty' ? [] : products
      return {
        total: all.length,
        active: all.filter((p) => p.status === 'active').length,
        lowStock: all.filter((p) => p.stock < LOW_STOCK).length,
        stockValue: all.reduce((sum, p) => sum + p.price * p.stock, 0),
        activity: mode === 'empty' ? [] : [...activity],
      }
    },
    async skuTaken(sku: string, id: string | null): Promise<boolean> {
      await request('skuTaken', sku)
      return products.some((p) => p.id !== id && p.sku === sku.trim().toUpperCase())
    },
    async create(input: ProductInput): Promise<Product> {
      await request('create', { ...input })
      const product: Product = { ...accept(input, null), id: `p${nextId++}`, updatedAt: new Date().toISOString() }
      products = [product, ...products]
      log('created', `${product.name} was created`)
      return { ...product }
    },
    async update(id: string, input: ProductInput): Promise<Product> {
      await request('update', { id, ...input })
      const index = products.findIndex((p) => p.id === id)
      if (index < 0) throw new Error('Not found')
      const product: Product = { ...accept(input, id), id, updatedAt: new Date().toISOString() }
      products[index] = product
      log('updated', `${product.name} was updated`)
      return { ...product }
    },
    async remove(ids: string[]): Promise<void> {
      await request('remove', [...ids])
      const gone = products.filter((p) => ids.includes(p.id))
      products = products.filter((p) => !ids.includes(p.id))
      log('deleted', gone.length === 1 ? `${gone[0]!.name} was deleted` : `${gone.length} products were deleted`)
    },
  }
}

export type FakeApi = ReturnType<typeof createFakeApi>
