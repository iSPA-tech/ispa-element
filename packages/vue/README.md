# @ispa-tech/element-vue

iSPA Element components for Vue 3 (`vue >= 3.5`, `tailwindcss >= 4.2`).

## Install

In a Vue 3 project that has Tailwind CSS 4:

```bash
npm install --save-exact @ispa-tech/element-vue @ispa-tech/element-tokens dayjs
```

`--save-exact` writes the exact version into `package.json`; commit the lockfile too. Versions are calendar dates, not semantic versions: a `^` range takes every later release of the year, including releases that change behaviour. Upgrade on purpose, all iSPA Element packages together, after reading the [upgrade notes](https://element.ispa.tech/guides/upgrading). The date pickers use `dayjs`.

Then add the [Tailwind setup](#tailwind-setup) to your main CSS file. Without it the components have no styles.

## Use

Import the components by name in the component that uses them:

```vue
<script setup lang="ts">
import { IButton, IInput } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const name = ref('')
</script>

<template>
  <IInput v-model="name" placeholder="Type a name" />
  <IButton variant="primary">Save</IButton>
</template>
```

Every field binds with `v-model`, the select included. `v-model:value`, the Ant Design Vue spelling, is neither an error nor a warning by default: the value is simply never written. [`checkUnknownProps`](#check-prop-names-in-templates) makes `vue-tsc` report it.

A table column list that is written on its own needs its type, or `align` and `fixed` become plain strings and the type check fails: `const columns: TableColumn[] = [...]`, with `type TableColumn` from `@ispa-tech/element-vue`.

`message` and `confirm` need their host once, near the root of the application: `<i-toast />` and `<i-confirm />` (or `<IToast />` and `<IConfirm />`). Without a host nothing is shown, and the console says nothing.

The other way is the plugin, which registers every component at once, at the cost of bundle size:

```ts
import { createApp } from 'vue'
import { IspaElement } from '@ispa-tech/element-vue'

createApp(App).use(IspaElement, { locale: () => 'en-US' })
```

With several Vue apps on one page, give each its own `app.config.idPrefix`: otherwise their ids and the names of their radio groups are the same, and choosing in one group clears the other.

Both ways need the [Tailwind setup](#tailwind-setup) below. To give options such as `locale` without the plugin, see [Bundle size](#bundle-size).

In a page that a server renders, `v-model` holds the value: what stood in a field before the script started, from a password manager or after Back, is replaced by the value of the page. Let the script draw a login form, so that the password manager fills it afterwards. Vue also copies the value of an input into its `value` attribute, for a password too.

## Texts

The components' built-in texts (button names, empty states, form rule messages) are English. Text packs for English and Vietnamese are exported from their own entries, so a bundle holds only the pack it imports. Without the plugin:

```ts
import { ISPA_ELEMENT_CONFIG, textsOf } from '@ispa-tech/element-vue'
import vi from '@ispa-tech/element-vue/locale/vi'

app.provide(ISPA_ELEMENT_CONFIG, { locale: () => 'vi-VN', t: textsOf(vi) })
```

With the plugin:

```ts
app.use(IspaElement, { locale: () => 'vi-VN', t: textsOf(vi) })
```

`textsOf` returns the English text of the component for a key the pack does not have. To change some texts, spread the pack: `textsOf({ ...vi, 'ispa.modal.ok': 'Đồng ý' })`. The rows of `i-attention-strip` are named by the application, so add `text.dashboard.attention.<key>` for each of them. The packs ship with releases after 2026.12.17.

## Links and a router

A breadcrumb and a tile with `href` draw a plain `<a href>`, which loads the page again in an application with Vue Router. `routeLinks` makes one click handler for the element around the screens that gives those clicks to the router:

```vue
<script setup lang="ts">
import { routeLinks } from '@ispa-tech/element-vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const follow = routeLinks((to) => router.push(to))
</script>

<template><main @click="follow"><RouterView /></main></template>
```

With `createWebHistory('/tasks/')` say `routeLinks(…, { base: '/tasks/' })`.

## Theme

`i-theme-switch` stores the visitor's choice (`light`, `dark` or `system`) and sets `data-theme` on `<html>` when it is pressed. To apply the stored theme before the first paint, call this in the app entry, before `mount`:

```ts
import { applyTheme, readTheme } from '@ispa-tech/element-vue'

applyTheme(readTheme())
```

The adapter exports these two functions from 2026.12.26. In an earlier release, import them from `@ispa-tech/element-core` and add it to your own dependencies at the same version; without that, pnpm cannot find the import. Give the page the colours of the tokens as well: `body { background: var(--color-bg); color: var(--color-ink); }`.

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

## Check prop names in templates

A Vue template accepts an attribute that the component does not declare, so a misspelled prop passes `vue-tsc`. An option of the Vue compiler tools, off by default, reports it:

```json
{
  "vueCompilerOptions": {
    "checkUnknownProps": true,
    "htmlAttributes": ["aria-*", "data-*", "id", "name", "role", "tabindex", "type", "required", "autocomplete", "maxlength"]
  }
}
```

Try it in a copy of your project first: it covers every component, not only those of this library. Without the `htmlAttributes` list it also reports correct native attributes on components, such as `id` and `data-testid`. A name in the list is not reported on any component. The option does not find misspelled events (`checkUnknownEvents` does, together with native listeners such as `@mouseenter`) or unknown slots. Checked with Vue 3.5.47 and vue-tsc 3.4.1.

## Auto-import

```ts
import Components from 'unplugin-vue-components/vite'
// The resolver has its own entry: a Vite config runs in Node, which cannot load the components.
// It ships as ESM and CommonJS, so it also loads from a vite.config.js without "type": "module".
import { IspaElementResolver } from '@ispa-tech/element-vue/resolver'

Components({ resolvers: [IspaElementResolver()] }) // <i-button> and <IButton>
```

## Bundle size

`app.use(IspaElement)` registers every component, so all of them end up in the bundle. An application that imports them by name, or lets the resolver above do it, leaves the plugin out and gives its options itself:

```ts
import { createApp } from 'vue'
import { IButton, IInput, ISPA_ELEMENT_CONFIG } from '@ispa-tech/element-vue'

const app = createApp(App)
// The options the plugin would take, all of them optional. Leave this line out to keep every default.
app.provide(ISPA_ELEMENT_CONFIG, { locale: () => 'vi-VN' })
app.component('IButton', IButton).component('IInput', IInput) // not needed with the resolver or with imports in each component
```

Up to 2026.12.17 the object given here must hold every option; later versions fill in the ones left out.

Measured on the production build of `examples/vue-admin-list` (13 components, package 2026.12.17, Vite 8); the figures are the whole JavaScript of the application, Vue included:

| | Raw | Gzip | Brotli |
| --- | --- | --- | --- |
| Plugin, every component | 812 kB | 246 kB | 196 kB |
| The 13 components by name | 319 kB | 102 kB | 89 kB |

The CSS does not change with this choice: Tailwind writes the classes listed in `classes.txt` (184 kB raw, 29 kB gzip in the same build).
