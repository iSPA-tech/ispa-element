# Admin list example (Vue 3, iSPA Element)

One admin screen for a list of people: filter by name and status, page through the list, edit a record, and recover from errors. It works down to a 360px wide screen. There is no backend: an in-memory fake API (`src/fake-api.ts`) holds 48 invented records, and a reload resets them.

The folder stands alone. It installs the published packages from npm and does not use anything else in the repository.

## Run it

Node 22.12 or newer. `overrides` in `package.json` lifts two packages under the test tools to versions without known advisories.

```sh
npm install
npm run dev
```

Open the address Vite prints. Add `?lang=vi` for Vietnamese. `npm run build` type-checks and builds, and `npm test` runs the tests.

## Packages

| Package | Version | Purpose |
| --- | --- | --- |
| `@ispa-tech/element-vue` | `^2026.12.17` | The components |
| `@ispa-tech/element-tokens` | `^2026.12.17` | Design tokens for Tailwind |
| `vue` | `^3.5` | |
| `tailwindcss`, `@tailwindcss/vite` | `^4.3` | Layout utilities |
| `vite`, `@vitejs/plugin-vue`, `typescript`, `vue-tsc` | | Build |
| `vitest`, `@vue/test-utils`, `jsdom` | | Tests |

`package-lock.json` pins what was verified.

## Setup that a new project needs

1. Register the components. In a new project, import them by name in the component that uses them (`import { IButton, IInput } from '@ispa-tech/element-vue'`). This example uses the plugin instead, `app.use(IspaElement, options)` in `src/main.ts`, which registers every component at the cost of bundle size (see "Not verified" below); its files use the `<i-…>` tags without importing them. The options used here are `locale` (number and date formats), `t` (translates the text built into the library) and `icons`. From the next release after 2026.12.17, the `library` texts can be replaced by the package's own text packs (`@ispa-tech/element-vue/locale/vi` with `textsOf`). Up to 2026.12.17 `i-empty` asks for an icon named `inbox-outline`, which the application has to register; later versions draw it themselves.
2. In `src/style.css`, import `tailwindcss` and the tokens, and let Tailwind scan the package with `@source "../node_modules/@ispa-tech/element-vue/dist"`. Without that line the components have no styles.
3. One `<i-toast />` near the root, for `message.success(...)`.
4. For Vitest, inline the `@ispa-tech` packages (`test.server.deps.inline` in `vite.config.ts`). Without it, form validation throws `Schema is not a constructor`.

## The three blocks

`src/App.vue` owns the query (`q`, `status`, `page`), keeps it in the URL, and connects the blocks. The blocks know nothing about routes, permissions or a backend.

### `FilterBar.vue`

| Prop | Meaning |
| --- | --- |
| `value` | The applied filters, `{ q, status }` |
| `count` | Number of results, or `null` while loading |
| `statuses`, `text` | Labels |
| `onApply(filters)` | Called by Apply, Enter and Clear filters |

The app goes back to page 1 on every apply.

### `RecordList.vue`

| Prop | Meaning |
| --- | --- |
| `query`, `pageSize` | What to show |
| `load(query, signal)` | Returns `Promise<{ rows, total }>` |
| `refreshKey` | Change it to fetch again without covering the rows |
| `locale`, `roles`, `statuses`, `text` | Formats and labels |
| `onLoaded(total)` | The total, or `null` when a load starts or fails |
| `onPageChange(page)`, `onClearFilters()`, `onEdit(person)` | What the person asked for |

Through a template ref it has `reload()` and `focusRow(id)`. An answer of an older request is dropped, even when `load` ignores the signal. A page that no longer exists moves to the last page.

When a save makes a record stop matching the filters, the row leaves the list and a message says that the changes were saved and why the person is no longer shown. Focus moves to the Edit button now at the same position (the next row, or the previous one at the end), or to the list itself when there is no such row, so keyboard users keep their place.

At 360px the rows do not scroll sideways. Below 768px the email, role, status and date columns are hidden and the same values are stacked in the name cell, so a person can read a whole record and reach Edit without dragging. This is the same `i-table`, using the column option `responsive`, so there is one Edit button per record and nothing is duplicated for keyboard users.

### `EditForm.vue`

| Prop | Meaning |
| --- | --- |
| `recordId` | The record to edit, or `null` for closed |
| `load(id, signal)`, `save(person)` | Data callbacks |
| `roles`, `statuses`, `text` | Labels |
| `onClose()`, `onSaved(person)` | The person left, or the save worked |
| `onAfterClose()` | The dialog is gone: put the focus back |

To show an error at a field, make `save` reject with `FieldError` (`src/types.ts`), for example `{ email: 'emailTaken' }`. To see it, give a person the email of another person, such as `briar.sample@example.test`. Any other rejection shows a message with Retry and keeps what was typed.

## Copy one block into another project

1. Do the setup above.
2. Copy the block from `src/blocks/`, plus `src/icons.ts` and the types it imports from `src/types.ts`.
3. Copy its part of `src/locales/en.ts` for the `text` prop. The blocks import `Messages` only as a type.
4. Replace `Person` with your record type: the columns in `RecordList.vue`, the fields and rules in `EditForm.vue`.

`EditForm` contains its own dialog that asks before unsaved changes are lost. It needs no other host component.

## The Simulate control

| Choice | Effect |
| --- | --- |
| Normal | Each request takes 250ms |
| Slow | Each request takes 2 seconds, so the loading states are visible |
| Fail next request | The next request fails, then the control returns to Normal |
| Fail next save | Lists and records load, and the next save fails. The control is behind the dialog, so choose this before pressing Edit |
| Empty data set | The list reports that there are no records at all |

Reload list sends the current query again, which is the way to see the list's loading and error states without changing a filter.

## Not verified

- Nothing was checked in a real browser: layout at 360px, the look in light and dark, long Vietnamese labels, keyboard use and screen readers. The tests run in jsdom, which has no layout.
- Focus return in Safari and Firefox.
- The Vietnamese text has not been reviewed by a second reader.
- The bundle size. All components are registered by the plugin, so the JavaScript is about 812 kB (246 kB gzip) and Vite warns about the chunk size. Importing the 13 components this example uses by name brings it to 319 kB (102 kB gzip); see "Bundle size" in the README of `@ispa-tech/element-vue`. The example keeps the plugin until the release after 2026.12.17, which lets an application give only some of the options without it.
