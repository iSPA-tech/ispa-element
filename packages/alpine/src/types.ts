/** The Alpine magics a data component reads from `this`. */
export type Magics = {
  $el: HTMLElement
  $watch: (property: string, callback: (value: unknown) => void) => void
  $dispatch: (event: string, detail?: unknown) => void
  $nextTick: (callback?: () => void) => Promise<void>
}
