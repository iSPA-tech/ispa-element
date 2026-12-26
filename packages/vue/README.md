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
