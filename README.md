# iSPA Element

[Tiếng Việt](README.vn.md)

Open-source, multi-framework component library under the npm scope `@ispa-tech/element-*`. Design tokens, behavior contracts (states, keyboard, ARIA, motion), a framework-free core and thin framework adapters, for Vue 3, Laravel Blade, React, Astro, Svelte, plain HTML and Shopify, and native components for React Native and Flutter.

**Documentation:** [element.ispa.tech](https://element.ispa.tech), in [English](https://element.ispa.tech/en), [Vietnamese](https://element.ispa.tech/vi) and [Spanish](https://element.ispa.tech/es), with live examples, props, keyboard maps and ARIA for every component.

<p>
  <img src="examples/vue-admin-list/screenshots/list-desktop-en.png" alt="An admin list built with iSPA Element: a filter bar, a table of people with status tags, and pagination" width="72%">
  <img src="examples/vue-admin-list/screenshots/edit-mobile-en.png" alt="The edit form of the same screen on a 360px wide phone" width="20%">
</p>

**Live demo:** [examples-element.ispa.tech/demo/admin-list](https://examples-element.ispa.tech/demo/admin-list/)

The screen above is [`examples/vue-admin-list`](examples/vue-admin-list): filters, a list, an edit form, slow and failed requests, English and Vietnamese, down to a 360px wide screen. It runs on the published packages and needs no backend.

## Start a new application

[`iSPA-tech/element-starters`](https://github.com/iSPA-tech/element-starters) has a small complete application for each of Vue, React and Laravel Blade: a menu, a list with search and pages, a form in a dialog, validation, loading and error states, light and dark. Copy the folder you need:

```sh
npx degit iSPA-tech/element-starters/vue my-app            # or .../react, or .../laravel-blade
```

## See larger applications

| Application | Built with | What it shows |
| --- | --- | --- |
| [Library Management](examples/library-management) ([live](https://element.ispa.tech/showcase/library)) | Vue | Lending and returning books: search on the server, dialogs, dates, rules of the domain |
| [Project and Task Management](examples/project-tasks) | React | A task list and a board, filters in the address, undo |
| [Course Registration](examples/course-registration) | Laravel Blade, Alpine | Seats and waiting lists, with the rules on the server and in transactions |

The data in all of them is invented.

## Try it

Run the example without cloning the repository (Node 22.12 or newer):

```sh
npx degit iSPA-tech/ispa-element/examples/vue-admin-list my-admin
cd my-admin
npm install
npm run dev
```

Or add the library to a Vue 3 project that has Tailwind CSS 4:

```sh
npm install @ispa-tech/element-vue @ispa-tech/element-tokens
```

```css
/* main.css */
@import "tailwindcss";
@import "@ispa-tech/element-tokens";
@import "@ispa-tech/element-tokens/dark-variant.css";
@source "../node_modules/@ispa-tech/element-vue/dist";
```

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

Components imported by name keep the bundle small. `app.use(IspaElement)` registers all of them at once; the [Vue guide](packages/vue/README.md) has both ways with measured sizes. The guides for the other frameworks are in the table below.

## Why iSPA Element

- **One look and one behavior on every platform.** Vue, Blade, React, Svelte, Astro, plain HTML, Shopify, React Native and Flutter share the design tokens and a written contract per component: states, keyboard, ARIA and motion.
- **Tested against those contracts.** Every web adapter runs the same browser checks for keyboard, focus, accessibility and appearance before a release.
- **Made for admin screens first.** Tables, forms, filters, dialogs and feedback are the components that got the most work, at the sizes real back offices use.
- **Examples that run.** Every component page in the documentation has live examples, and the examples in this repository install the published packages.
- **Documentation in English, Vietnamese and Spanish, MIT license.**

## Choose a package

| Your project | Install | Components | Guide |
| --- | --- | --- | --- |
| Vue 3 | `npm install @ispa-tech/element-vue @ispa-tech/element-tokens` | Every component | [Vue](https://element.ispa.tech/getting-started/vue) |
| Laravel Blade | `composer require ispa-tech/element-blade` and `npm install alpinejs @ispa-tech/element-alpine @ispa-tech/element-tokens` | All but the chart. The confirm dialog and the notification have no tag: use `$ispaConfirm`, `x-ispa-confirm` and `$ispaNotify` | [Blade](https://element.ispa.tech/getting-started/blade) |
| React, Next.js | `npm install @ispa-tech/element-react @ispa-tech/element-css` | Over 60, the ones most pages use | [React](https://element.ispa.tech/getting-started/react) |
| A page without a framework | `npm install @ispa-tech/element-html`, or two files from a CDN | Over 60, the ones most pages use | [Plain HTML](https://element.ispa.tech/getting-started/html) |
| Astro | `npm install @ispa-tech/element-astro` | Over 60, the ones most pages use | [Astro](https://element.ispa.tech/getting-started/astro) |
| Svelte 5, SvelteKit | `npm install @ispa-tech/element-svelte` | Over 60, the ones most pages use | [Svelte](https://element.ispa.tech/getting-started/svelte) |
| Shopify | A theme app extension, as a zip file in the [releases](https://github.com/iSPA-tech/ispa-element/releases) | 26 blocks | [Shopify](https://element.ispa.tech/getting-started/shopify) |
| Mendix | Widgets from [element-mendix-widget](https://github.com/iSPA-tech/element-mendix-widget) | 47 widgets | [Mendix](https://element.ispa.tech/getting-started/mendix) |

Only the Vue and the Blade components need Tailwind CSS. The others bring compiled CSS.

### Mobile apps

| Your project | Install | Components | Guide |
| --- | --- | --- | --- |
| React Native, Expo | `npm install @ispa-tech/element-react-native react-native-svg react-native-safe-area-context` | Over 60, the same set as React | [React Native](https://element.ispa.tech/getting-started/react-native) |
| Flutter | `flutter pub add ispa_element` | Over 60, the same set as React | [Flutter](https://element.ispa.tech/getting-started/flutter) |

They are native, with sheets, dialogs and touch targets made for phones. An Ionic or Capacitor app uses the web packages above.

## Packages

All packages have the same version number, `YYYY.M.N`: the year, the month and the count of releases in that month. Update them together.

In an application, pin the exact version (`npm install --save-exact …`, `composer require ispa-tech/element-blade:VERSION`) and commit the lockfile. The number is a date, not a semantic version: a `^` range takes every later release of the same year, including releases that change behaviour, and none of the next year.

| Package | Purpose |
| --- | --- |
| `@ispa-tech/element-tokens` | Tailwind 4 `@theme` design tokens (CSS only) |
| `@ispa-tech/element-contracts` | Behavior contracts validated by JSON Schema |
| `@ispa-tech/element-core` | Framework-free TypeScript logic |
| `@ispa-tech/element-vue` | Vue 3 plugin, resolver and components |
| `ispa-tech/element-blade` (Composer, `packages/blade`) | Laravel Blade components with the same props and markup as the Vue components |
| `@ispa-tech/element-alpine` | Alpine.js 3 plugin: reveal and count directives, behavior of the Blade components |
| `@ispa-tech/element-css` | The styles as compiled CSS with BEM class names, for pages without Tailwind |
| `@ispa-tech/element-react` | React components on those styles, for Next.js too |
| `@ispa-tech/element-html` | One stylesheet and one script for plain HTML pages |
| `@ispa-tech/element-astro` | The components for Astro, as plain HTML from the server |
| `@ispa-tech/element-svelte` | The components for Svelte 5 and SvelteKit |
| `packages/shopify` | The theme app extension for Shopify. It is not on npm. |
| `@ispa-tech/element-react-native` | The components for React Native |
| `ispa_element` (pub.dev, `packages/flutter`) | The components as Flutter widgets |
| `@ispa-tech/element-codemod` | Inventory of Ant Design Vue usage and rewrite to element components, driven by the contracts |

Peer dependencies: `tailwindcss >= 4.2` and `vue >= 3.5` (Vue adapter), `alpinejs >= 3.13` (Alpine adapter), `react >= 18`, `astro >= 5` and `svelte >= 5.57`. See `CONTRIBUTING.md` for development.

## Compatibility

| Package | Needs |
| --- | --- |
| `element-vue` | Vue 3.5 or later, Tailwind CSS 4.2 or later; `dayjs` 1.11 for the date pickers |
| `element-blade` | PHP 8.3 with `ext-intl`, Laravel 12 or 13, Tailwind CSS 4.2 or later, Alpine.js 3.13 or later |
| `element-react` | React 18 or later |
| `element-svelte` | Svelte 5.57 or later |
| `element-astro` | Astro 5 or later |
| `element-react-native` | React 19, React Native 0.81, `react-native-svg` 15, `react-native-safe-area-context` 5, or later |
| `ispa_element` (Flutter) | Flutter 3.44, Dart 3.12, or later |

**Browsers.** The packages with compiled CSS work in Chrome 114, Firefox 128 and Safari 17, or later. The Vue and Blade packages need at least the [browsers of Tailwind CSS 4](https://tailwindcss.com/docs/compatibility). The browser checks of every pull request run in Chromium. Firefox and WebKit are not part of those checks, and the components are not tested on an installed Safari, on iOS or with screen readers such as VoiceOver.

## For coding agents

`@ispa-tech/element-contracts` carries the contracts and the component registry, for the version you install. The repository is also a marketplace for the `ispa-element` agent skill of Claude Code and Codex:

```bash
claude plugin marketplace add iSPA-tech/ispa-element
claude plugin install ispa-element@ispa-element
```

See [Using iSPA Element with AI agents](https://element.ispa.tech/guides/ai-agents).

## Known limits

- The Vue components are made for an application that runs in the browser. Server rendering, as in Nuxt, is not checked.
- Blade has no chart. React, Astro, Svelte and plain HTML have the components most pages use, not all of them.
- The React package has no form component that checks fields.
- `send-once` and a busy button stop most double submits, but they are no idempotency: the server still has to refuse a duplicate that does harm.

More limits of a release are in the [upgrade notes](https://element.ispa.tech/guides/upgrading).

## Releases, upgrades and reports

- [Releases](https://github.com/iSPA-tech/ispa-element/releases), and a `CHANGELOG.md` in each package folder.
- [Upgrade notes](https://element.ispa.tech/guides/upgrading). From Ant Design Vue: [`@ispa-tech/element-codemod`](packages/codemod/README.md).
- [Report a bug](https://github.com/iSPA-tech/ispa-element/issues/new/choose) with a small reproduction. To change the code, read [CONTRIBUTING.md](CONTRIBUTING.md). A vulnerability goes to the private form in [SECURITY.md](SECURITY.md).

## 0.x

The previous Vue 3 `ispa-element` 0.x library is kept on branch `legacy/0.x`.

## Credits

The projects this library takes ideas or code from are in [CREDITS.md](CREDITS.md).

## License

MIT
