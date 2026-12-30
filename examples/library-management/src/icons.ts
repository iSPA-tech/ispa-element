import { h, type FunctionalComponent } from 'vue'

// Inline outline icons, so the application needs no icon package.
const icon = (path: string): FunctionalComponent => () =>
  h('svg', { viewBox: '0 0 24 24', class: 'size-5 shrink-0', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, [h('path', { d: path })])

export const TodayIcon = icon('m3 12 9-9 9 9M5 10v10h5v-5h4v5h5V10')
export const LendIcon = icon('M12 4v11m0-11L8 8m4-4 4 4M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4')
export const LoansIcon = icon('M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4M12 8v4l3 2')
export const BookIcon = icon('M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3Zm0 13a3 3 0 0 1 3-3h11')
export const ReadersIcon = icon('M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-6 9a6 6 0 0 1 12 0M16 3.5a4 4 0 0 1 0 7M18 14a6 6 0 0 1 3 6')
export const MenuIcon = icon('M4 7h16M4 12h16M4 17h16')
export const PlusIcon = icon('M12 5v14M5 12h14')

/** Paths for the icon registry: `i-empty` asks for `inbox-outline`. */
export const REGISTRY = {
  'inbox-outline': 'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm1 2v8h4a3 3 0 0 0 6 0h4V6H5Z',
}
