// What every page of packages/gate/src/stacked-modal.spec.ts shares. Modal A opens modal B; the OK of B waits until the test answers it.
export type StackedWindow = {
  /** The test answers the oldest OK of B that still waits. */
  answerOk: () => void
  rejectOk: () => void
  setA: (open: boolean) => void
  setB: (open: boolean) => void
  /** Both dialogs close in one update. */
  closeBoth: () => void
  /** Both dialogs leave the page. */
  unmount: () => void
}

/** `ab`: modal A comes first, in the markup of a framework or in the calls of a page without one. `ba`: modal B does. */
export const lowerFirst = () => new URLSearchParams(location.search).get('order') !== 'ba'

/** The promises that the OK of B gives. */
export function held() {
  const waiting: { fulfil: () => void; reject: (reason: Error) => void }[] = []
  return {
    hold: () => new Promise<void>((fulfil, reject) => waiting.push({ fulfil, reject })),
    answerOk: () => waiting.shift()!.fulfil(),
    rejectOk: () => waiting.shift()!.reject(new Error('Not saved')),
  }
}
export const expose = (tools: StackedWindow) => void Object.assign(window, tools)
