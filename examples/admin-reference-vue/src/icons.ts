import { h, type FunctionalComponent } from 'vue'

// Inline outline icons, so the application needs no icon package.
const icon = (path: string): FunctionalComponent => () =>
  h('svg', { viewBox: '0 0 24 24', class: 'size-5 shrink-0', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, [h('path', { d: path })])

export const HomeIcon = icon('m3 12 9-9 9 9M5 10v10h5v-5h4v5h5V10')
export const BoxIcon = icon('M21 7.5 12 3 3 7.5m18 0-9 4.5m9-4.5v9L12 21m0-9L3 7.5m9 4.5v9M3 7.5v9L12 21')
export const MenuIcon = icon('M4 7h16M4 12h16M4 17h16')
export const PlusIcon = icon('M12 5v14M5 12h14')

/** Paths for the icon registry: `i-empty` asks for `inbox-outline`. */
export const REGISTRY = {
  'inbox-outline': 'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm1 2v8h4a3 3 0 0 0 6 0h4V6H5Z',
}
