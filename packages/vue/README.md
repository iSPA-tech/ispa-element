# @ispa-tech/element-vue

iSPA Element components for Vue 3 (`vue >= 3.5`, `tailwindcss >= 4.2`).

```ts
import { createApp } from 'vue'
import { IspaElement } from '@ispa-tech/element-vue'

createApp(App).use(IspaElement, { locale: () => 'en-US' })
```

## Tailwind setup

Components carry their classes as Tailwind utilities, so your Tailwind must scan the package. In your main CSS:

```css
@import "tailwindcss";
@import "@ispa-tech/element-tokens";
@source "../node_modules/@ispa-tech/element-vue/dist";
```

The `@source` line covers both `dist/index.js` and `dist/classes.txt`. `classes.txt` lists every Tailwind candidate found in the component sources (static `class`, `:class` bindings and class maps in script), extracted with Tailwind's own scanner. Adjust the relative path to where your CSS file lives.

## Auto-import

```ts
import Components from 'unplugin-vue-components/vite'
import { IspaElementResolver } from '@ispa-tech/element-vue'

Components({ resolvers: [IspaElementResolver()] }) // <i-button> and <IButton>
```
