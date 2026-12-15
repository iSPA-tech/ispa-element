import { createRotator, prefersReducedMotion, type Rotator } from '@ispa-tech/element-core'

export type TextEffectOptions = {
  /** The keywords. Default: the JSON array in the element's `data-words`. */
  words?: string[]
  /** Milliseconds a keyword stays. Default 2400. */
  interval?: number
}

/**
 * `x-data="ispaTextEffect({ interval })"` on the root of a rotating `<x-ispa::text-effect effect="rotate" autoplay>`.
 * Steps the `[data-part="rotating-word"]` through the keywords, with a pause button (`@click="toggle()"`) that is
 * shown only when rotation can run: under reduced motion the word stays and the button stays hidden. The other
 * effects need no script besides `x-ispa-reveal` on the root.
 */
export function ispaTextEffect(options: TextEffectOptions = {}) {
  let rotator: Rotator | null = null
  let root: HTMLElement | null = null
  return {
    paused: false,
    init(this: { $el: HTMLElement; paused: boolean }) {
      root = this.$el
      const word = () => root?.querySelector<HTMLElement>('[data-part="rotating-word"]')
      let words = options.words
      if (!words) {
        try {
          words = JSON.parse(root.dataset.words ?? '[]') as string[]
        } catch {
          words = []
        }
      }
      const control = root.querySelector<HTMLElement>('[data-part="control"]')
      if (prefersReducedMotion() || words.length < 2) return
      if (control) control.hidden = false
      rotator = createRotator(words, {
        interval: options.interval ?? 2400,
        onChange: (index) => {
          const current = word()
          if (!current) return
          // A fresh node restarts the CSS entrance animation.
          const next = current.cloneNode(false) as HTMLElement
          next.textContent = words[index] ?? ''
          current.replaceWith(next)
        },
      })
      rotator.start()
    },
    toggle(this: { paused: boolean }) {
      this.paused = !this.paused
      if (this.paused) rotator?.stop()
      else rotator?.start()
      const control = root?.querySelector<HTMLElement>('[data-part="control"]')
      control?.setAttribute('aria-pressed', String(this.paused))
      root?.querySelector<HTMLElement>('[data-icon="pause"]')?.toggleAttribute('hidden', this.paused)
      root?.querySelector<HTMLElement>('[data-icon="play"]')?.toggleAttribute('hidden', !this.paused)
    },
    destroy() {
      rotator?.stop()
      rotator = null
    },
  }
}
