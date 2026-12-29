import { expose, type Name } from './dialog-stack.ts'

/** The page script for plain HTML and Astro: the dialogs `#a`, `#b` and `#c`. */
export function bindDialogStack(): void {
  const byId = (name: Name) => document.getElementById(name) as HTMLDialogElement
  expose({
    show: (...names) => names.forEach((name) => byId(name).showModal()),
    drop: (name) => byId(name).closest('ispa-dialog')!.remove(),
    shut: (...names) => names.forEach((name) => byId(name).close()),
  })
}
