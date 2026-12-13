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
// The resolver has its own entry: a Vite config runs in Node, which cannot load the components.
// It ships as ESM and CommonJS, so it also loads from a vite.config.js without "type": "module".
import { IspaElementResolver } from '@ispa-tech/element-vue/resolver'

Components({ resolvers: [IspaElementResolver()] }) // <i-button> and <IButton>
```

## Ant Design Vue side by side

An application that still shows Ant Design Vue components gives them the same colours with the bridge. It reads the token values in effect on the root, so call it again when the theme changes:

```ts
import { createAntdTheme } from '@ispa-tech/element-vue/antd-theme'

const { light, darkTokens, darkComponents } = createAntdTheme()
// light theme:  <a-config-provider :theme="light">
// dark theme:   { ...light, algorithm: theme.darkAlgorithm, token: { ...light.token, ...darkTokens }, components: darkComponents }
```

`light` is right while the root is light; `darkTokens` and `darkComponents` are right while it has `.dark` or `[data-theme="dark"]`.

## Unit tests with Vitest

Let Vite process the package and the icon component it uses (which ships a `.vue` file), so the tests share one copy of Vue:

```ts
test: { server: { deps: { inline: [/@ispa-tech\/element-/, '@jamescoyle/vue-icon'] } } }
```
