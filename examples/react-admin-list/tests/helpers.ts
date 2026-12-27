import { act } from '@testing-library/react'

export const settle = async () => {
  for (let i = 0; i < 3; i++) await act(() => new Promise((resolve) => setTimeout(resolve, 5)))
}
export const deferred = <T>() => {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => (resolve = done))
  return { promise, resolve }
}
/** Goes one entry back or forward and waits until the address has changed. */
export const travel = async (step: 'back' | 'forward') => {
  await act(async () => {
    const moved = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }))
    history[step]()
    await moved
  })
  await settle()
}
export const get = <T extends Element = HTMLElement>(selector: string) => {
  const node = document.querySelector<T>(selector)
  if (!node) throw new Error(`Nothing matches ${selector}`)
  return node
}
export const all = <T extends Element = HTMLElement>(selector: string) => Array.from(document.querySelectorAll<T>(selector))
export const text = () => document.body.textContent ?? ''
