import { expect, type Page } from '@playwright/test'

/** The form of a theme, in which the buyer chooses another variant. */
const choose = (id: number) => async (page: Page) =>
  page.evaluate((value) => {
    const form = document.querySelector('form[action="/cart/add"]') ?? Object.assign(document.createElement('form'), { action: '/cart/add', innerHTML: '<input type="hidden" name="id"><input type="radio" aria-label="Size">' })
    document.querySelector('main')!.append(form)
    form.querySelector<HTMLInputElement>('[name="id"]')!.value = String(value)
    form.querySelector('[type="radio"]')!.dispatchEvent(new Event('change', { bubbles: true }))
    form.remove()
  }, id)
/** The event of Shopify for the same. */
const select = (id: number) => async (page: Page) =>
  page.evaluate((value) => void document.dispatchEvent(Object.assign(new Event('shopify:product:select', { bubbles: true }), { promise: Promise.resolve({ variant: { id: `gid://shopify/ProductVariant/${value}` } }) })), id)
const shown = (text: string) => async (page: Page) => expect(page.locator('.ispa-badge:visible')).toHaveText(text)
export const gateActions = { basic: [shown('Only 3 left'), choose(103), shown('Sold out'), select(102), shown('In stock')] }
