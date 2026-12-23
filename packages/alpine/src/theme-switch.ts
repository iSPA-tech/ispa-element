import { applyTheme, changeTheme, readTheme, resolveTheme, rovingKeys, watchSystemTheme, watchTheme, type ThemeChoice } from '@ispa-tech/element-core'
import type { Magics } from './types.ts'

const CHOICES: ThemeChoice[] = ['light', 'dark', 'system']

/**
 * `x-data="ispaThemeSwitch()"` on the root of `<x-ispa::theme-switch>`. `choice` is the stored choice (`light`, `dark`
 * or `system`) and `shown` the theme on the page. The markup binds `aria-checked` or `aria-pressed` to them.
 * `choose(value, from)` applies and stores a choice (`from` is the pressed button, where the expressive reveal starts),
 * `toggle(from)` flips light and dark, `key(event, index)` does the arrow keys, Home and End of the segmented variant.
 * `system` follows the OS while the page is open. The root raises `change` with the choice in `detail`.
 */
export function ispaThemeSwitch() {
  let root: HTMLElement | null = null
  let stop: Array<() => void> = []
  return {
    choice: 'system' as ThemeChoice,
    shown: 'light' as 'light' | 'dark',
    init(this: { $el: HTMLElement; choice: ThemeChoice; shown: 'light' | 'dark' }) {
      const self = this
      root = this.$el
      // The stored choice is shown, not applied: applying it before the first paint is the job of the head script.
      this.choice = readTheme()
      this.shown = resolveTheme(this.choice)
      stop = [
        watchSystemTheme(() => {
          if (self.choice !== 'system') return
          applyTheme('system')
          self.shown = resolveTheme('system')
        }),
        // Another switch on the page changed the theme.
        watchTheme((next) => {
          self.choice = next
          self.shown = resolveTheme(next)
        }),
      ]
    },
    choose(this: Magics & { choice: ThemeChoice; shown: 'light' | 'dark' }, next: ThemeChoice, from?: Element | null) {
      const same = next === this.choice
      // A stored choice that the page never applied (no head script) is applied by a press on it.
      if (same && (next === 'system' || document.documentElement.dataset.theme === next)) return
      this.choice = next
      changeTheme(next, { from, reveal: root?.closest('[data-motion="expressive"]') != null })
      this.shown = resolveTheme(next)
      if (!same) this.$dispatch('change', next)
    },
    toggle(this: { shown: 'light' | 'dark'; choose(next: ThemeChoice, from?: Element | null): void }, from?: Element | null) {
      this.choose(this.shown === 'dark' ? 'light' : 'dark', from)
    },
    key(this: { choose(next: ThemeChoice, from?: Element | null): void }, event: KeyboardEvent, index: number) {
      const to = rovingKeys(event, index, CHOICES.length)
      if (to === null) return
      event.preventDefault()
      const options = Array.from(root?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])
      this.choose(CHOICES[to]!, options[to])
      options[to]?.focus()
    },
    destroy() {
      stop.forEach((off) => off())
      stop = []
      root = null
    },
  }
}
