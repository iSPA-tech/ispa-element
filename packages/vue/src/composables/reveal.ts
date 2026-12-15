import { onBeforeUnmount, onMounted, type Ref } from 'vue'
import { observeReveal } from '@ispa-tech/element-core'

/**
 * The Vue twin of the `x-ispa-reveal` directive. The element is in its final state in the markup. When it mounts and
 * is not on screen yet it gets `data-reveal="pending"`; on entering the viewport that attribute is removed and
 * `data-revealed` is set. An element already on screen, and every element under reduced motion, gets `data-revealed`
 * at once and is never hidden. Style the waiting state with `data-[reveal=pending]:` utilities.
 */
export function useReveal(target: Ref<HTMLElement | null | undefined>, threshold = 0): void {
  let stop: (() => void) | null = null
  onMounted(() => {
    const el = target.value
    if (!el) return
    let shown = false
    stop = observeReveal(el, {
      threshold,
      onReveal: () => {
        shown = true
        el.removeAttribute('data-reveal')
        el.setAttribute('data-revealed', '')
      },
    })
    if (!shown) el.setAttribute('data-reveal', 'pending')
  })
  onBeforeUnmount(() => stop?.())
}
