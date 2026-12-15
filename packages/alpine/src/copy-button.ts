import { copyText } from '@ispa-tech/element-core'

export type CopyButtonOptions = {
  /** The text to copy. */
  value?: string
  /** CSS selector of an element whose text is copied when there is no `value`. */
  target?: string
  /** Milliseconds the copied state stays. Default 2000. */
  timeout?: number
}

type Labels = { idle: string; copied: string; failed: string }

/**
 * `x-data="ispaCopyButton({ value, target, timeout })"` on the wrapper of a `<x-ispa::copy-button>`, with the three
 * labels as JSON in `data-labels` (the server writes them in the page language). `run()` copies, then shows the
 * copied (or failed) label for `timeout` ms; `label` and `announcement` feed the visible label and the live region.
 * The wrapper gets `data-state` and raises `ispa-copy` (detail `{ text }`) or `ispa-copy-error`.
 */
export function ispaCopyButton(options: CopyButtonOptions = {}) {
  let timer: ReturnType<typeof setTimeout> | null = null
  // `$el` inside an event handler is the element that handled the event, so the wrapper is kept from `init`.
  let root: HTMLElement | null = null
  return {
    state: 'idle' as 'idle' | 'copied' | 'failed',
    labels: { idle: 'Copy', copied: 'Copied', failed: 'Copy failed, select the text' } as Labels,
    init(this: { $el: HTMLElement; labels: Labels }) {
      root = this.$el
      try {
        this.labels = { ...this.labels, ...(JSON.parse(this.$el.dataset.labels ?? '{}') as Partial<Labels>) }
      } catch {
        // Keep the English defaults.
      }
    },
    get label(): string {
      return this.labels[this.state]
    },
    get announcement(): string {
      return this.state === 'idle' ? '' : this.labels[this.state]
    },
    async run(this: { state: 'idle' | 'copied' | 'failed' }) {
      const text = options.value || (options.target ? (document.querySelector(options.target)?.textContent ?? '') : '')
      const ok = await copyText(text)
      if (timer) clearTimeout(timer)
      this.state = ok ? 'copied' : 'failed'
      if (root) root.dataset.state = this.state
      if (ok) root?.dispatchEvent(new CustomEvent('ispa-copy', { detail: { text }, bubbles: true }))
      else {
        const el = options.target ? document.querySelector(options.target) : null
        const selection = window.getSelection()
        if (el && selection) {
          const range = document.createRange()
          range.selectNodeContents(el)
          selection.removeAllRanges()
          selection.addRange(range)
        }
        root?.dispatchEvent(new CustomEvent('ispa-copy-error', { bubbles: true }))
      }
      timer = setTimeout(() => {
        this.state = 'idle'
        if (root) root.dataset.state = 'idle'
      }, options.timeout ?? 2000)
    },
    destroy() {
      if (timer) clearTimeout(timer)
    },
  }
}
