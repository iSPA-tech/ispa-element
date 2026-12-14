import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/**
 * Whether the expressive motion layer is on for an element: `data-motion="expressive"` on it or an ancestor, and the
 * OS not asking for reduced motion. It mirrors the `expressive:` CSS variant, for the few effects that need an extra
 * element or a measurement (a sliding indicator) and so cannot be done with classes alone. False until mounted, and
 * on the server, so the default render never carries the layer.
 */
export function useExpressiveMotion(getElement: () => Element | null): Ref<boolean> {
  const on = ref(false)
  let observer: MutationObserver | null = null
  const read = () => {
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    on.value = !reduce && getElement()?.closest('[data-motion="expressive"]') != null
  }
  onMounted(() => {
    read()
    // The switch can be flipped at run time (a settings toggle).
    observer = new MutationObserver(read)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'], subtree: true })
  })
  onBeforeUnmount(() => observer?.disconnect())
  return on
}
