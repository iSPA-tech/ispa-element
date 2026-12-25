import { once } from './start.ts'

/** Draw every bar of the page again, from the cart as Shopify has it now. */
async function update(): Promise<void> {
  const blocks = [...document.querySelectorAll<HTMLElement>('[data-free-shipping]')]
  if (!blocks.length) return
  const cart = await fetch(blocks[0]!.dataset.cart!, { headers: { accept: 'application/json' } }).then((answer) => (answer.ok ? (answer.json() as Promise<{ total_price: number }>) : null))
  if (!cart) return
  for (const block of blocks) {
    const goal = Number(block.dataset.freeShipping)
    const missing = Math.max(0, goal - cart.total_price)
    const percent = Math.min(100, Math.floor((cart.total_price * 100) / goal))
    const away = block.querySelector<HTMLElement>('[data-away]')!
    const amount = new Intl.NumberFormat(block.dataset.locale, { style: 'currency', currency: block.dataset.currency! }).format(missing / 100)
    away.textContent = away.dataset.away!.replace('[amount]', amount)
    away.hidden = missing === 0
    block.querySelector<HTMLElement>('[data-reached]')!.hidden = missing > 0
    const progress = block.querySelector('[role="progressbar"]')!
    progress.setAttribute('aria-valuenow', String(percent))
    for (const el of [progress, progress.querySelector('.ispa-progress__bar')!]) {
      const name = el === progress ? 'ispa-progress' : 'ispa-progress__bar'
      el.classList.toggle(`${name}--success`, missing === 0)
      el.classList.toggle(`${name}--primary`, missing > 0)
    }
    progress.querySelector<HTMLElement>('.ispa-progress__bar')!.style.setProperty('--gap', `${100 - percent}%`)
  }
}

once('free-shipping', () => {
  // The standard events of Shopify: a theme sends them, and so does an app that changes the cart. `promise` is there when the cart has changed.
  for (const name of ['shopify:cart:lines-update', 'shopify:cart:discount-update'])
    document.addEventListener(name, (event) => void Promise.resolve((event as Event & { promise?: Promise<unknown> }).promise).then(update, () => undefined))
  // Back from the checkout, the browser shows the page as it was.
  addEventListener('pageshow', (event) => void (event.persisted && update()))
})
