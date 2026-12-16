import { relativeTime } from '@ispa-tech/element-core'

type State = 'idle' | 'saving' | 'saved' | 'error'
const STATES: State[] = ['idle', 'saving', 'saved', 'error']

export type SaveStatusOptions = {
  /** The state the server wrote. Default `idle`. */
  state?: State
  /** When it was saved: ISO 8601 string or epoch ms. */
  savedAt?: string | number | null
  /** BCP 47 locale for the relative time; empty takes the page language. */
  locale?: string
}

type Labels = { saved: string; savedAt: string; error: string }

/**
 * `x-data="ispaSaveStatus({ state, savedAt, locale })"` on the root of a `<x-ispa::save-status>`, with the three texts
 * as JSON in `data-labels`. `statusText` is what the `role="status"` element shows: the text of `saved` (with the
 * relative time when `savedAt` is set, refreshed once a minute) and `error`, and nothing for `idle` and `saving`.
 * A page script drives it with `window.dispatchEvent(new CustomEvent('ispa-save-status', { detail: { id, state, savedAt } }))`;
 * the root needs an `id`, and an event for another `id` is ignored. `retry()` raises `ispa-save-status-retry`.
 */
export function ispaSaveStatus(options: SaveStatusOptions = {}) {
  let root: HTMLElement | null = null
  let timer: ReturnType<typeof setInterval> | undefined
  return {
    state: (options.state ?? 'idle') as State,
    savedAt: (options.savedAt ?? '') as string | number,
    now: Date.now(),
    labels: { saved: 'Saved', savedAt: 'Saved {time}', error: 'Could not save' } as Labels,
    init(this: { $el: HTMLElement; labels: Labels; now: number }) {
      const self = this
      root = this.$el
      try {
        this.labels = { ...this.labels, ...(JSON.parse(root.dataset.labels ?? '{}') as Partial<Labels>) }
      } catch {
        // Keep the English defaults.
      }
      timer = setInterval(() => (self.now = Date.now()), 60_000)
    },
    get statusText(): string {
      if (this.state === 'error') return this.labels.error
      if (this.state !== 'saved') return ''
      const locale = options.locale || root?.ownerDocument.documentElement.lang || undefined
      const when = this.savedAt === '' ? '' : relativeTime(this.savedAt, this.now, locale)
      return when ? this.labels.savedAt.replace('{time}', when) : this.labels.saved
    },
    update(detail: { id?: string; state?: string; savedAt?: string | number | null } | undefined) {
      if (!root?.id || detail?.id !== root.id || !STATES.includes(detail.state as State)) return
      this.state = detail.state as State
      this.savedAt = detail.savedAt ?? ''
      this.now = Date.now()
    },
    retry() {
      root?.dispatchEvent(new CustomEvent('ispa-save-status-retry', { bubbles: true }))
    },
    destroy() {
      if (timer !== undefined) clearInterval(timer)
    },
  }
}
