import { expose, held, lowerFirst } from './stacked-modal.ts'

/** The page script around the dialogs `#a` and `#b` of plain HTML and Astro: the package has no waiting OK, so the page waits by itself. */
export function bindStacked(): void {
  const { hold, answerOk, rejectOk } = held()
  const byId = (id: string) => document.getElementById(id) as HTMLDialogElement
  const [a, b] = [byId('a'), byId('b')]
  const add = (selector: string) => {
    const el = document.querySelector(selector)!
    el.textContent = String(Number(el.textContent) + 1)
  }
  document.querySelector('#count')!.addEventListener('click', () => add('[data-testid="presses"]'))
  a.querySelector('[data-ok]')!.addEventListener('click', () => a.close())
  // An answer closes only the B that asked for it.
  let visit = 0
  b.addEventListener('close', () => visit++)
  b.querySelector('[data-ok]')!.addEventListener('click', () => {
    add('output')
    const asked = visit
    hold().then(() => void (visit === asked && b.close()), () => {})
  })
  const set = (dialog: HTMLDialogElement, open: boolean) => (open ? dialog.showModal() : dialog.close())
  expose({
    answerOk,
    rejectOk,
    setA: (open) => set(a, open),
    setB: (open) => set(b, open),
    closeBoth: () => (lowerFirst() ? [a, b] : [b, a]).forEach((dialog) => dialog.close()),
    unmount: () => document.querySelector('#dialogs')!.remove(),
  })
}
