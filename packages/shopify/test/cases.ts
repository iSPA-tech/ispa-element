import type { Scene } from '../scripts/liquid.ts'

/** Markup in a prop of a component: a snippet for Svelte. */
export interface Html {
  html: string
}
export const html = (text: string): Html => ({ html: text })

/** One setting of a block in a store. Each is a page of the gate, too. */
export interface Case extends Scene {
  /** The components the block must write, as `[name, props]`, in their order on the page. `children` and other content is a text or `html('…')`. */
  same?: Array<[name: string, props: Record<string, unknown>]>
  /** Nothing is written, because there is nothing to show. */
  empty?: boolean
}
export type Cases = Record<string, Case>

const stock = { inventory_management: 'shopify', inventory_policy: 'deny' }
const VARIANTS = [
  { ...stock, id: 101, title: 'M', sku: 'LS-01-M', price: 4500, compare_at_price: 6000, available: true, inventory_quantity: 3 },
  { ...stock, id: 102, title: 'L', sku: 'LS-01-L', price: 6000, compare_at_price: null, available: true, inventory_quantity: 40 },
  { ...stock, id: 103, title: 'XL', sku: 'LS-01-XL', price: 4500, compare_at_price: 6000, available: false, inventory_quantity: 0 },
]
export const PRODUCT = {
  title: 'Linen shirt',
  url: '/products/linen-shirt',
  vendor: 'Hoa Lu',
  type: 'Shirts',
  tags: ['linen', 'summer', 'New in'],
  description: '<p>A light shirt of <strong>washed linen</strong>.</p>',
  variants: VARIANTS,
  selected_or_first_available_variant: VARIANTS[0],
}

const picture = (color: string, alt: string) => ({
  src: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1200"><rect width="1600" height="1200" fill="${color}"/></svg>`)}`,
  width: 1600,
  height: 1200,
  alt,
})
export const IMAGES = [picture('#0ea5e9', 'A shirt'), picture('#10b981', 'The collar'), picture('#f59e0b', 'The sleeve'), picture('#ef4444', 'The back')]
