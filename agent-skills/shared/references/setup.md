# Setup, per adapter

Do this once per project. With a newer registry, `lookup setup` prints the steps of the installed version; they win over this page. Most "unstyled component" faults are here. Sources are listed at the end.

## Vue (Vue 3.5 or later, Tailwind CSS 4.2 or later)

```bash
npm install @ispa-tech/element-vue @ispa-tech/element-tokens dayjs
```

```css
@import "tailwindcss";
@import "@ispa-tech/element-tokens";
@import "@ispa-tech/element-tokens/dark-variant.css";
@source "../node_modules/@ispa-tech/element-vue/dist";
```

- Tailwind must scan the package. The `@source` path is relative to the CSS file. [1]
- Import by name (`import { IButton } from '@ispa-tech/element-vue'`) to keep the bundle small. `app.use(IspaElement)` registers everything, as `<i-button>`. A tag that shows as plain text with "Failed to resolve component" is neither imported nor registered. [1][3]
- Leave `dark-variant.css` out if the project declares its own `dark` variant. [1]
- Vitest: `test: { server: { deps: { inline: [/@ispa-tech\/element-/] } } }`. [2]
- Server rendering (Nuxt) is not part of the library's checks. [2]

## React (React 18 or later, no Tailwind needed)

```bash
npm install @ispa-tech/element-react @ispa-tech/element-css
```

- Import the styles once: `@ispa-tech/element-css/all.css`, or `tokens.css` plus the files of the components used. `show` lists the files each component needs. [4][5]
- In the releases after 2026.12.27, components from `@ispa-tech/element-react/styled` bring their own styles with Vite and with Turbopack; import only `tokens.css` beside them. Do not use it in tests that Node.js loads itself. [5]
- Next.js App Router: functions such as `onChange` cannot cross from a server component, so that code goes in a `'use client'` file. [4]
- Attributes have React names (`aria-label`, not `ariaLabel`). [5]

## Blade (PHP 8.3 with ext-intl, Laravel 12 or 13, Tailwind 4, Alpine 3)

```bash
composer require ispa-tech/element-blade
npm install alpinejs @ispa-tech/element-alpine @ispa-tech/element-tokens
```

```css
@import "tailwindcss";
@import "@ispa-tech/element-tokens";
@source "../../vendor/ispa-tech/element-blade/resources/views";
@source "../../node_modules/@ispa-tech/element-alpine/dist/classes.txt";
```

```js
import Alpine from 'alpinejs'
import IspaAlpine from '@ispa-tech/element-alpine'
Alpine.plugin(IspaAlpine)
Alpine.start()
```

- Keep both `@source` lines. The paths are for `resources/css/app.css`; a wrong path does not fail the build, the components just have no styles. [6]
- Put `<x-ispa::strings />` once in the layout, and one `<x-ispa::toast />` for toasts. [6]
- Run `php artisan view:clear` before checking a styling fix. [3]
- Props are written in kebab case (`native-type`, `model-value`); other attributes merge onto the root element. [6]

## Svelte (5.57 or later) and Astro (5 or later)

`npm install @ispa-tech/element-svelte` or `@ispa-tech/element-astro`. There is nothing else to set up: each component brings its stylesheet. `data-theme="light"` or `"dark"` on `<html>` sets the theme. [7][8]

## Plain HTML

`npm install @ispa-tech/element-html`, then `import '@ispa-tech/element-html'` and `import '@ispa-tech/element-html/element.css'`, or copy `element.css` and `element.iife.js` from its `dist` folder. A script that changes a value or the markup inside an `ispa-` tag calls `refresh()` on the tag. [9]

## Codex: a paragraph in AGENTS.md

A normal step of the installation for Codex. Starting in version 0.176.0, Codex CLI leaves skill descriptions out of the model's initial skill list by default, so it sees the name of this skill but not when to use it. Ask the user to add the text of `agent-skills/codex/AGENTS.snippet.md` (in the library repository) to the project's own `AGENTS.md`. Do not edit that file unless the user asks for it. [10]

## Sources

1. packages/vue/README.md (in the npm package of each adapter, `README.md`)
2. https://element.ispa.tech/getting-started/vue
3. https://element.ispa.tech/guides/troubleshooting
4. https://element.ispa.tech/getting-started/react
5. packages/react/README.md
6. packages/blade/README.md and https://element.ispa.tech/getting-started/blade
7. packages/svelte/README.md
8. packages/astro/README.md
9. packages/html/README.md
10. https://github.com/iSPA-tech/ispa-element/blob/main/agent-skills/codex/AGENTS.snippet.md
