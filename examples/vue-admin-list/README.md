# Admin list example (Vue 3, iSPA Element)

One admin screen for a list of people: filter by name and status, page through the list, edit a record, and recover from errors. It works down to a 360px wide screen. There is no backend: an in-memory fake API (`src/fake-api.ts`) holds 48 invented records, and a reload resets them.

The folder stands alone. It installs the published packages from npm and does not use anything else in the repository.

## Run it

Node 22.12 or newer. `overrides` in `package.json` lifts two packages under the test tools to versions without known advisories.

```sh
npm install
npm run dev
```

Open the address Vite prints. Add `?lang=vi` for Vietnamese. `npm run build` type-checks and builds, and `npm test` runs the tests in jsdom.

The browser tests in `e2e/` run the screen in Chromium: filtering, clearing the filters, a save that fails and is retried, where the focus goes when the dialog closes, and the layout at five widths. They start their own dev server on port 4451, which has to be free.

```sh
npx playwright install chromium   # once
npm run test:browser
```

## Packages

| Package | Version | Purpose |
| --- | --- | --- |
| `@ispa-tech/element-vue` | `^2026.12.18` | The components |
| `@ispa-tech/element-tokens` | `^2026.12.18` | Design tokens for Tailwind |
| `vue` | `^3.5` | |
| `tailwindcss`, `@tailwindcss/vite` | `^4.3` | Layout utilities |
| `vite`, `@vitejs/plugin-vue`, `typescript`, `vue-tsc` | | Build |
| `vitest`, `@vue/test-utils`, `jsdom` | | Tests |
| `@playwright/test` | `^1.66` | Browser tests |
| `vue-router` | `^5.7` | Only for `routed/` and its tests |

`package-lock.json` pins what was verified.

## Setup that a new project needs

1. Import the components by name in the component that uses them (`import { IButton, IInput } from '@ispa-tech/element-vue'`). The `<i-button>` tags in the templates resolve to those imports, so only the components in use reach the bundle. `src/main.ts` gives the options under `ISPA_ELEMENT_CONFIG`: `locale` (number and date formats), `t` and `icons`. The other way is the plugin, `app.use(IspaElement, options)`, which registers every component at once.
2. In `src/style.css`, import `tailwindcss` and the tokens, and let Tailwind scan the package with `@source "../node_modules/@ispa-tech/element-vue/dist"`. Without that line the components have no styles.
3. One `<i-toast />` near the root, for `message.success(...)`.

Vitest needs no extra setting. Up to 2026.12.17 the `@ispa-tech` packages had to be inlined (`test.server.deps.inline`), or form validation threw `Schema is not a constructor`.

## Languages

The screen's own words are in `src/locales/en.ts` and `src/locales/vi.ts`. The words built into the components (button names, empty states, form rule messages) come from the package's text packs, `@ispa-tech/element-vue/locale/en` and `/vi`, passed to `t` through `textsOf` in `src/main.ts`. The link at the top of the screen switches both.

## The three blocks

`src/App.vue` owns the query (`q`, `status`, `page`), keeps it in the URL, and connects the blocks. The blocks know nothing about routes, permissions or a backend.

### `use-list-query.ts`

The behaviour of a list, without markup and without knowing the record type or the backend.

`useUrlQuery({ read, write, cleared })` keeps the applied query in the address. It returns `query`, `apply(filters, { replace })`, `clear()`, `setPage(page)` and `correctPage(page)`. A change made by the person adds a history entry when the address changes. The first load and a corrected page replace the entry. Back and Forward restore the query. An app with a router gives it a `source`, see below.

`useListRows(() => query, { load, pageSize, isFiltered, onPageChange })` returns `rows`, `total`, `loading`, `failed`, `shown` (the query the rows belong to), `filtered`, `page` and `toPage(page)` for the pager, `reload()` and `refresh()`. It drops the answer of an older request. A failed request keeps the last good rows. `filtered` with no rows means that nothing matches; without it there are no records.

### In an app with a router

The query lives in a `UrlSource` (`src/blocks/url-source.ts`): `read()` gives the search string, `write(search, 'push' | 'replace')` changes it, `subscribe(changed)` tells of Back, Forward and links. Without a `source` the History API is used, and nothing has to change for a screen without a router. The list does not import a router, so an app pays for one only when it has one.

With Vue Router, copy `routed/vue-router-source.ts` and write `useUrlQuery({ ..., source: vueRouterSource(useRouter()) })` in the component of the route. It works like this:

- A change shows at once and the router follows. When the router refuses it, the query goes back to the address, which costs one more request.
- A filter that is the same as the address adds no entry. Several changes in one go end at the last one.
- Leaving for another screen sends no request for the list.
- The scroll position belongs to the router: its scroll setting also runs when a filter or the page changes.
- A page that no longer exists is corrected through the router. If that answer comes while the router is still loading another screen, the correction wins over the way there.

`npm run dev:routed` opens the screen in a small app with two routes, and `npm run test:browser:routed` tests it in Chromium (port 5351). The router is a development dependency of this folder and is not in the normal build.

Not supported: rendering the whole screen on a server. The query itself can be made without a window (`tests/no-window.test.ts`), with an empty query, the route of a memory history, or a source that reads the request. The rows are not loaded there and passed on.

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
| `onPageChange(page, correction)`, `onClearFilters()`, `onEdit(person)` | What the person asked for. `correction` marks a page that no longer exists |

Through a template ref it has `reload()` and `focusRow(id)`. An answer of an older request is dropped, even when `load` ignores the signal. A page that no longer exists moves to the last page. After a failed request the rows and the pager of the last good answer stay under the error, and Retry or the failed page number loads again.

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

### `RecordDialog.vue` and `use-row-focus.ts`

`RecordDialog` is the dialog of `EditForm` without the fields: `open`, `recordId` (`null` starts a new record from `blank()`), `load`, `save`, `rules(draft)`, `readError(error)` for field errors or a server message, `text`, `title`, `width`, and the three callbacks. The default slot gets `draft`, `saving` and `errors`.

`useRowFocus(region, rows)` keeps the keyboard user's place: `opened(id)` when a row is opened or acted on, `focusRow(id)` once the dialog is gone. The rows need a button with `data-edit-id`.

## Copy one block into another project

1. Do the setup above.
2. Copy the block from `src/blocks/` (`RecordList.vue` needs `use-list-query.ts`, `url-source.ts` and `use-row-focus.ts`, `EditForm.vue` needs `RecordDialog.vue`), plus `src/icons.ts` and the types it imports from `src/types.ts`.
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

## Bundle size

The components are imported by name. In the production build the JavaScript is about 345 kB (110 kB gzip), Vue and both text packs included. Registering every component with the plugin gave 814 kB (250 kB gzip) on the same version. See "Bundle size" in the README of `@ispa-tech/element-vue`.

## Not verified

- The browser tests run in Chromium only. They check widths of 360, 390, 640 (which stands for 1280px at 200% zoom), 768 and 1280px, not a real phone or the zoom setting of a browser.
- The dark theme, screen readers, and keyboard use beyond opening and closing the edit dialog.
- Focus return in Safari and Firefox.
- The Vietnamese text has not been reviewed by a second reader.
