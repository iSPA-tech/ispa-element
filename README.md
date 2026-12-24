# iSPA Element

Open-source, multi-framework component library under the npm scope `@ispa-tech/element-*`. Design tokens, behavior contracts (states, keyboard, ARIA, motion), a framework-free core and thin framework adapters, starting with Vue 3 and Tailwind CSS 4.

This is the v2 monorepo (`2.0.0-next` on the `next` dist-tag). Packages:

| Package | Purpose |
| --- | --- |
| `@ispa-tech/element-tokens` | Tailwind 4 `@theme` design tokens (CSS only) |
| `@ispa-tech/element-contracts` | Behavior contracts validated by JSON Schema |
| `@ispa-tech/element-core` | Framework-free TypeScript logic |
| `@ispa-tech/element-vue` | Vue 3 plugin, resolver and components |
| `@ispa-tech/element-css` | The styles as compiled CSS with BEM class names, for pages without Tailwind (not on npm yet) |
| `@ispa-tech/element-react` | 62 React components on those styles, for Next.js too (not on npm yet) |
| `@ispa-tech/element-html` | One stylesheet and one script for plain HTML pages (not on npm yet) |
| `@ispa-tech/element-astro` | The components for Astro, as plain HTML from the server (not on npm yet) |
| `@ispa-tech/element-svelte` | The components for Svelte 5 and SvelteKit (not on npm yet) |
| `packages/shopify` | A theme app extension for Shopify with 26 blocks. It builds a folder for an app and is not for npm. |
| `@ispa-tech/element-alpine` | Alpine.js 3 plugin: reveal and count directives, behavior of the Blade components |
| `@ispa-tech/element-codemod` | Inventory of Ant Design Vue usage and rewrite to element components, driven by the contracts |
| `ispa-tech/element-blade` (Composer, `packages/blade`) | Laravel Blade components with the same props and markup as the Vue components |

Peer dependencies: `tailwindcss >= 4.2`, `vue >= 3.5` (Vue adapter), `alpinejs >= 3.13` (Alpine adapter). See `CONTRIBUTING.md` for development.

## 0.x

The previous Vue 3 `ispa-element` 0.x library is kept on branch `legacy/0.x`.

## License

MIT
