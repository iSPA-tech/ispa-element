import { chooseCodeTab, readCodeTab, rovingKeys, watchCodeTab } from '@ispa-tech/element-core'

export type CodeBlockOptions = {
  /** The tab group; blocks with the same group share the chosen tab on the page and in `localStorage`. */
  group?: string
  /** The label of each tab, in order. The group matches tabs by label. */
  labels?: string[]
}

/**
 * `x-data="ispaCodeBlock({ group, labels })"` on the root of `<x-ispa::code-block>`. `index` is the chosen tab (the
 * server writes the first); the markup binds `aria-selected`, `tabindex`, the `invisible` class and `aria-hidden` to it.
 * `choose(i)` picks a tab, `key(event, i)` does the arrow keys, Home and End (they choose as they move the focus).
 * With a `group` the stored tab is applied on load and the block follows the other blocks of the group, as `i-code-block`.
 */
export function ispaCodeBlock(options: CodeBlockOptions = {}) {
  const labels = options.labels ?? []
  const self = {}
  let stop: (() => void) | null = null
  return {
    index: 0,
    init(this: { index: number }) {
      const host = this
      if (!options.group) return
      const follow = (label: string) => {
        const at = labels.indexOf(label)
        if (at >= 0) host.index = at
      }
      const saved = readCodeTab(options.group)
      if (saved !== null) follow(saved)
      stop = watchCodeTab(options.group, follow, self)
    },
    choose(this: { index: number }, index: number) {
      if (index === this.index || labels[index] === undefined) return
      this.index = index
      if (options.group) chooseCodeTab(options.group, labels[index]!, self)
    },
    key(this: { index: number; choose(index: number): void }, event: KeyboardEvent, index: number) {
      const next = rovingKeys(event, index, labels.length)
      if (next === null) return
      event.preventDefault()
      this.choose(next)
      const bar = (event.currentTarget as HTMLElement | null)?.parentElement
      bar?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus()
    },
    destroy() {
      stop?.()
      stop = null
    },
  }
}
