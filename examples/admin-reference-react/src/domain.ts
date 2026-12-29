// Types, labels and formats of the reference admin. This file and `fake-api.ts` are identical in the Vue and the
// React application; `e2e/parity.e2e.ts` fails when they differ.

export type Category = 'audio' | 'wearables' | 'home' | 'office'
export type Status = 'active' | 'draft' | 'archived'
export type SortKey = '' | 'name' | 'price' | 'stock'
export type SortOrder = '' | 'ascend' | 'descend'

export type ProductInput = {
  name: string
  sku: string
  category: Category | undefined
  price: number | null
  stock: number | null
  status: Status
  description: string
}
export type Product = ProductInput & { id: string; category: Category; price: number; stock: number; updatedAt: string }

export type ListQuery = { q: string; category: Category | ''; status: Status | ''; sort: SortKey; order: SortOrder; page: number }
export type ListResult = { rows: Product[]; total: number }
export type Activity = { id: number; kind: 'created' | 'updated' | 'deleted'; text: string; at: string }
export type Dashboard = { total: number; active: number; lowStock: number; stockValue: number; activity: Activity[] }

export type SimulateMode = 'normal' | 'slow' | 'fail-read' | 'fail-save' | 'empty' | 'unstable'

export const PAGE_SIZE = 10
export const LOW_STOCK = 10
export const SKU_PATTERN = /^[A-Z]{3}-\d{4}$/

export const CATEGORY_LABELS: Record<Category, string> = { audio: 'Audio', wearables: 'Wearables', home: 'Home', office: 'Office' }
export const STATUS_LABELS: Record<Status, string> = { active: 'Active', draft: 'Draft', archived: 'Archived' }
export const STATUS_COLORS: Record<Status, string> = { active: 'success', draft: 'processing', archived: 'default' }
export const CATEGORY_OPTIONS = (Object.keys(CATEGORY_LABELS) as Category[]).map((value) => ({ value, label: CATEGORY_LABELS[value] }))
export const STATUS_OPTIONS = (Object.keys(STATUS_LABELS) as Status[]).map((value) => ({ value, label: STATUS_LABELS[value] }))
export const SIMULATE_LABELS: Record<SimulateMode, string> = {
  normal: 'Normal',
  slow: 'Slow network',
  'fail-read': 'Loading fails',
  'fail-save': 'Saving fails',
  empty: 'No data',
  unstable: 'Unstable check',
}

export const MESSAGES = {
  nameRequired: 'Enter a name.',
  skuRequired: 'Enter an SKU.',
  skuPattern: 'Use three capital letters, a dash and four digits, such as AUD-1001.',
  skuTaken: 'This SKU is already used.',
  skuUnchecked: 'The SKU could not be checked. Try again.',
  categoryRequired: 'Choose a category.',
  priceRequired: 'Enter a price.',
  stockRequired: 'Enter the stock.',
  priceForActive: 'An active product needs a price above zero.',
  saveFailed: 'The server did not save the change. Your values are kept.',
  deleteFailed: 'The server did not delete. Try again.',
  outOfDate: 'The form changed while it was being checked. Please save again.',
}

export const blankProduct = (): ProductInput => ({ name: '', sku: '', category: undefined, price: null, stock: null, status: 'draft', description: '' })

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const day = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
export const formatMoney = (value: number) => money.format(value)
export const formatDate = (iso: string) => day.format(new Date(iso))

const one = <T extends string>(value: unknown, allowed: readonly string[]): T | '' => (typeof value === 'string' && allowed.includes(value) ? (value as T) : '')

/** The list query from the address. Unknown values are ignored. */
export function readQuery(get: (key: string) => unknown): ListQuery {
  const q = get('q')
  const page = Number(get('page'))
  const sort = one<SortKey>(get('sort'), ['name', 'price', 'stock'])
  return {
    q: typeof q === 'string' ? q : '',
    category: one<Category>(get('category'), Object.keys(CATEGORY_LABELS)),
    status: one<Status>(get('status'), Object.keys(STATUS_LABELS)),
    sort,
    order: sort ? one<SortOrder>(get('order'), ['ascend', 'descend']) || 'ascend' : '',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  }
}

export function writeQuery(query: ListQuery): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(query)) if (value && !(key === 'page' && value === 1)) out[key] = String(value)
  return out
}
