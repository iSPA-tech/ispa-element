import { editOutcome, isImeKey } from '@ispa-tech/element-core'

export type EditableTextOptions = {
  /** The text at the start (the server writes the same text in the page). */
  value?: string
  /** An empty text is refused with a message. Default true. */
  required?: boolean
  /** Shown, muted, while the text is empty. */
  placeholder?: string
}

type Labels = { required: string; saving: string }
type Self = {
  $el: HTMLElement
  $refs: Record<string, HTMLElement | undefined>
  $nextTick: (cb: () => void) => Promise<void>
  state: 'display' | 'editing' | 'saving'
  current: string
  draft: string
  error: string
  labels: Labels
}

/**
 * `x-data="ispaEditableText({ value, required, placeholder })"` on the root of a `<x-ispa::editable-text>`, with the
 * refs `field` (the input), `pencil` (the edit button) and the strings as JSON in `data-labels`. `state` is `display`,
 * `editing` or `saving`; `current` is the text shown, `draft` the text in the field and `error` the message under it.
 * `start()`, `commit()` and `cancel()` are the three actions, `onFocusout(event)` saves when the focus leaves the
 * component. On a changed text the root raises the cancelable `ispa-editable-text-save` (detail `{ value, done }`):
 * a page that saves in the background calls `event.preventDefault()` and later `detail.done()` or `detail.done('message')`;
 * a page that does not is not waited for and the text is taken at once. The root raises `ispa-editable-text-change`
 * (detail `{ value }`) when the text is taken and `ispa-editable-text-cancel` when the visitor cancels.
 */
export function ispaEditableText(options: EditableTextOptions = {}) {
  // `$el` inside an event handler is the element that handled the event, so the root is kept from `init`.
  let root: HTMLElement | null = null
  return {
    state: 'display' as 'display' | 'editing' | 'saving',
    current: options.value ?? '',
    draft: '',
    error: '',
    labels: { required: 'This field cannot be empty', saving: 'Saving…' } as Labels,
    init(this: Self) {
      root = this.$el
      try {
        this.labels = { ...this.labels, ...(JSON.parse(this.$el.dataset.labels ?? '{}') as Partial<Labels>) }
      } catch {
        // Keep the English defaults.
      }
    },
    get empty(): boolean {
      return this.current === ''
    },
    get shown(): string {
      return this.current === '' ? (options.placeholder ?? '') : this.current
    },
    get status(): string {
      return this.state === 'saving' ? this.labels.saving : ''
    },
    // The focus follows a change of state only when it was on this component (or nowhere).
    moveFocus(this: Self, target: HTMLElement | undefined) {
      const active = document.activeElement
      if (!active || active === document.body || root?.contains(active)) target?.focus()
    },
    start(this: Self) {
      this.draft = this.current
      this.error = ''
      this.state = 'editing'
      void this.$nextTick(() => {
        const field = this.$refs.field as HTMLInputElement | undefined
        field?.focus()
        field?.select()
      })
    },
    accept(this: Self, value: string) {
      this.current = value
      root?.dispatchEvent(new CustomEvent('ispa-editable-text-change', { detail: { value }, bubbles: true }))
    },
    commit(this: Self & { moveFocus: (t: HTMLElement | undefined) => void; accept: (v: string) => void }, fromBlur = false) {
      if (this.state !== 'editing') return
      const outcome = editOutcome(this.draft, this.current, options.required !== false)
      if (outcome.kind === 'required') {
        this.error = this.labels.required
        if (!fromBlur) this.$refs.field?.focus()
        return
      }
      const close = () => {
        this.state = 'display'
        this.error = ''
        if (!fromBlur) void this.$nextTick(() => this.moveFocus(this.$refs.pencil))
      }
      if (outcome.kind === 'unchanged') return close()
      this.error = ''
      let settled = false
      const done = (message?: string) => {
        if (settled || this.state !== 'saving') return
        settled = true
        if (message) {
          this.error = message
          this.state = 'editing'
          // A visitor already typing elsewhere is not pulled back.
          void this.$nextTick(() => this.moveFocus(this.$refs.field))
          return
        }
        this.accept(outcome.value)
        this.state = 'display'
        void this.$nextTick(() => this.moveFocus(this.$refs.pencil))
      }
      // Saving is set before the event, so a page that calls `done()` at once is understood.
      this.state = 'saving'
      const event = new CustomEvent('ispa-editable-text-save', { detail: { value: outcome.value, done }, bubbles: true, cancelable: true })
      root?.dispatchEvent(event)
      // Nothing took the save: nothing can say when it is done, so the text is taken at once.
      if (!event.defaultPrevented && !settled) {
        settled = true
        this.accept(outcome.value)
        this.state = 'display'
        if (!fromBlur) void this.$nextTick(() => this.moveFocus(this.$refs.pencil))
      }
    },
    cancel(this: Self & { moveFocus: (t: HTMLElement | undefined) => void }) {
      if (this.state !== 'editing') return
      this.state = 'display'
      this.error = ''
      root?.dispatchEvent(new CustomEvent('ispa-editable-text-cancel', { bubbles: true }))
      void this.$nextTick(() => this.moveFocus(this.$refs.pencil))
    },
    // Escape is taken only while there is an edit to cancel: otherwise the drawer or dialog around it gets the key.
    escape(this: Self & { cancel: () => void }, event: KeyboardEvent) {
      if (this.state !== 'editing' || isImeKey(event)) return
      event.stopPropagation()
      this.cancel()
    },
    // Enter that confirms a character of an input method is not a save.
    enter(this: Self & { commit: () => void }, event: KeyboardEvent) {
      if (!isImeKey(event)) this.commit()
    },
    onFocusout(this: Self & { commit: (fromBlur?: boolean) => void }, event: FocusEvent) {
      // The window lost the focus, not the field: the visitor went to copy a word.
      if (!document.hasFocus()) return
      const next = event.relatedTarget as Node | null
      if (next && root?.contains(next)) return
      this.commit(true)
    },
  }
}
