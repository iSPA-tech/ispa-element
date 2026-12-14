import { onBeforeUnmount, ref, type Ref } from 'vue'

/** ant-design's screen widths: `xs` is under 576px, the others are minimums. */
export const SCREEN_QUERIES = {
  xs: '(max-width: 575.98px)',
  sm: '(min-width: 576px)',
  md: '(min-width: 768px)',
  lg: '(min-width: 992px)',
  xl: '(min-width: 1200px)',
  xxl: '(min-width: 1600px)',
} as const
export type Screen = keyof typeof SCREEN_QUERIES
/** From the widest to the narrowest: the first that matches and has a value wins. */
export const SCREEN_ORDER: Screen[] = ['xxl', 'xl', 'lg', 'md', 'sm', 'xs']

/**
 * Which screen widths match now, kept up to date while the component lives. Without `matchMedia` (a server render)
 * no screen is known and the answer is empty.
 */
export function useScreens(): Ref<Partial<Record<Screen, boolean>>> {
  const screens = ref<Partial<Record<Screen, boolean>>>({})
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return screens
  const stops: Array<() => void> = []
  for (const name of SCREEN_ORDER) {
    const query = window.matchMedia(SCREEN_QUERIES[name])
    const update = () => {
      screens.value = { ...screens.value, [name]: query.matches }
    }
    update()
    query.addEventListener('change', update)
    stops.push(() => query.removeEventListener('change', update))
  }
  onBeforeUnmount(() => stops.forEach((stop) => stop()))
  return screens
}
