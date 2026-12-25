import { once } from './start.ts'

/**
 * A block that says something of a variant writes it once for each, in an element with `data-variant="<id>"`, all but the chosen one with `hidden`.
 * This shows another one when the buyer chooses it.
 */
export function followVariant(): void {
  once('variant', () => {
    const show = (id: string) => {
      for (const block of document.querySelectorAll('.ispa-store:has([data-variant])')) {
        const all = [...block.querySelectorAll<HTMLElement>('[data-variant]')]
        // Another product on the page has other variants.
        if (all.some((el) => el.dataset.variant === id)) for (const el of all) el.hidden = el.dataset.variant !== id
      }
    }
    // The event of Shopify, which a theme may send. Its promise gives the variant.
    document.addEventListener('shopify:product:select', (event) => {
      void (event as Event & { promise?: Promise<{ variant?: { id?: string } }> }).promise?.then((result) => result.variant?.id && show(String(result.variant.id).split('/').pop()!), () => undefined)
    })
    // Every theme keeps the variant in the field `id` of the product form. Some write it there without an event, after the one of the option.
    document.addEventListener('change', (event) => {
      const form = (event.target as Element).closest('form[action*="/cart/add"], product-info, [data-section], .shopify-section')
      const read = () => {
        const field = (form ?? document).querySelector<HTMLInputElement>('form[action*="/cart/add"] [name="id"], [name="id"][form]')
        if (field?.value) show(field.value)
      }
      read()
      setTimeout(read, 300)
      setTimeout(read, 1500)
    })
  })
}
