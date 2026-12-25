# iSPA Element

Open-source, multi-framework component library under the npm scope `@ispa-tech/element-*`. Design tokens, behavior contracts (states, keyboard, ARIA, motion), a framework-free core and thin framework adapters, for Vue 3, Laravel Blade, React, Astro, Svelte, plain HTML and Shopify.

This is the v2 monorepo. All packages have the same version number, `YYYY.M.N`: the year, the month and the count of releases in that month. Packages:

| Package | Purpose |
| --- | --- |
| `@ispa-tech/element-tokens` | Tailwind 4 `@theme` design tokens (CSS only) |
| `@ispa-tech/element-contracts` | Behavior contracts validated by JSON Schema |
| `@ispa-tech/element-core` | Framework-free TypeScript logic |
| `@ispa-tech/element-vue` | Vue 3 plugin, resolver and components |
| `@ispa-tech/element-css` | The styles as compiled CSS with BEM class names, for pages without Tailwind |
| `@ispa-tech/element-react` | 62 React components on those styles, for Next.js too |
| `@ispa-tech/element-html` | One stylesheet and one script for plain HTML pages |
| `@ispa-tech/element-astro` | The components for Astro, as plain HTML from the server |
| `@ispa-tech/element-svelte` | The components for Svelte 5 and SvelteKit |
| `packages/shopify` | A theme app extension for Shopify with 26 blocks. It is not on npm: the [releases](https://github.com/iSPA-tech/ispa-element/releases) have it as a zip file. |
| `@ispa-tech/element-alpine` | Alpine.js 3 plugin: reveal and count directives, behavior of the Blade components |
| `@ispa-tech/element-codemod` | Inventory of Ant Design Vue usage and rewrite to element components, driven by the contracts |
| `ispa-tech/element-blade` (Composer, `packages/blade`) | Laravel Blade components with the same props and markup as the Vue components |

Peer dependencies: `tailwindcss >= 4.2` and `vue >= 3.5` (Vue adapter), `alpinejs >= 3.13` (Alpine adapter), `react >= 18`, `astro >= 5` and `svelte >= 5.57`. Only the Vue and the Blade components need Tailwind CSS. See `CONTRIBUTING.md` for development.

## 0.x

The previous Vue 3 `ispa-element` 0.x library is kept on branch `legacy/0.x`.

## License

MIT
