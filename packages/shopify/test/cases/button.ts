import { type Cases } from '../cases.ts'

export default {
  basic: { same: [['IButton', { variant: 'primary', size: 'md', href: '/collections/all', children: 'Shop now' }]] },
  two: {
    settings: { height: 'lg', second_button: 'Read our story', second_link: '/pages/about', center: true, new_tab: true },
    same: [
      ['IButton', { variant: 'primary', size: 'lg', href: '/collections/all', target: '_blank', rel: 'noopener', children: 'Shop now' }],
      ['IButton', { size: 'lg', href: '/pages/about', children: 'Read our story' }],
    ],
  },
  wide: { settings: { look: 'ghost', wide: true, height: 'base' }, same: [['IButton', { variant: 'ghost', size: 'base', block: true, href: '/collections/all', children: 'Shop now' }]] },
  nothing: { settings: { link: null }, empty: true },
} satisfies Cases
