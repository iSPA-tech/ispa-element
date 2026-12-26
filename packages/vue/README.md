# @ispa-tech/element-vue

iSPA Element components for Vue 3 (`vue >= 3.5`, `tailwindcss >= 4.2`).

```ts
import { createApp } from 'vue'
import { IspaElement } from '@ispa-tech/element-vue'

createApp(App).use(IspaElement, { locale: () => 'en-US' })
```

## Theme

`i-theme-switch` stores the visitor's choice (`light`, `dark` or `system`) and sets `data-theme` on `<html>` when it is pressed. To apply the stored theme before the first paint, call this in the app entry, before `mount`:

```ts
import { applyTheme, readTheme } from '@ispa-tech/element-core'

applyTheme(readTheme())
```

## Tailwind setup

Components carry their classes as Tailwind utilities, so your Tailwind must scan the package. In your main CSS:

```css
@import "tailwindcss";
@import "@ispa-tech/element-tokens";
@import "@ispa-tech/element-tokens/dark-variant.css";
@source "../node_modules/@ispa-tech/element-vue/dist";
```

The `@source` line covers both `dist/index.js` and `dist/classes.txt`. `classes.txt` lists every Tailwind candidate found in the component sources (static `class`, `:class` bindings and class maps in script), extracted with Tailwind's own scanner. Adjust the relative path to where your CSS file lives.

The `dark-variant.css` line makes `dark:` follow `.dark` and `data-theme="dark"`. Without it, table lines and tags keep their light colours on a dark page when the operating system is light. Leave it out if your project declares a `dark` variant of its own.

## Auto-import

```ts
import Components from 'unplugin-vue-components/vite'
// The resolver has its own entry: a Vite config runs in Node, which cannot load the components.
// It ships as ESM and CommonJS, so it also loads from a vite.config.js without "type": "module".
import { IspaElementResolver } from '@ispa-tech/element-vue/resolver'

Components({ resolvers: [IspaElementResolver()] }) // <i-button> and <IButton>
```

## Bundle size

`app.use(IspaElement)` registers every component, so all of them end up in the bundle. An application that uses a few components imports them by name, or lets the resolver above do it, and leaves the plugin out:

```ts
import { createApp } from 'vue'
import { IButton, IInput, ISPA_ELEMENT_CONFIG } from '@ispa-tech/element-vue'

const app = createApp(App)
// The options the plugin would take. Leave this line out to keep every default.
app.provide(ISPA_ELEMENT_CONFIG, { locale: () => 'vi-VN', icons })
app.component('IButton', IButton).component('IInput', IInput) // not needed with the resolver or with imports in each component
```

Measured on the production build of `examples/vue-admin-list` (13 components, package 2026.12.17, Vite 8); the figures are the whole JavaScript of the application, Vue included:

| | Raw | Gzip | Brotli |
| --- | --- | --- | --- |
| Plugin, every component | 812 kB | 246 kB | 196 kB |
| The 13 components by name | 319 kB | 102 kB | 89 kB |

The CSS does not change with this choice: Tailwind writes the classes listed in `classes.txt` (184 kB raw, 29 kB gzip in the same build).
