import { watchExpressiveMotion } from '@ispa-tech/element-core'
import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/**
 * Whether the expressive motion layer is on for an element: `data-motion="expressive"` on it or an ancestor, and the
 * OS not asking for reduced motion. It mirrors the `expressive:` CSS variant, for the few effects that need an extra
 * element or a measurement (a sliding indicator) and so cannot be done with classes alone. False until mounted, and
 * on the server, so the default render never carries the layer. Both settings are followed while the component lives.
 */
export function useExpressiveMotion(getElement: () => Element | null): Ref<boolean> {
  const on = ref(false)
  let stop: (() => void) | null = null
  onMounted(() => {
    stop = watchExpressiveMotion(getElement, (value) => (on.value = value))
  })
  onBeforeUnmount(() => stop?.())
  return on
}
