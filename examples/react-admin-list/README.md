# Admin list example (React, iSPA Element)

The React version of `../vue-admin-list`: one screen for a list of people, with a filter by name and status, paging, an edit dialog, loading, empty and error states, the query kept in the address, and English and Vietnamese. There is no backend: an in-memory fake API (`src/fake-api.ts`) holds 48 invented records, and a reload resets them.

The folder stands alone. It installs the published packages from npm and uses only their public entry points.

## Run it

Node 22.12 or newer.

```sh
npm ci
npm run dev
```

Open the address Vite prints. Add `?lang=vi` for Vietnamese. `npm run build` type-checks and builds. `npm test` runs the tests in jsdom.

```sh
npx playwright install chromium   # once
npm run test:browser              # starts its own dev server on port 4481
```

## Packages

| Package | Version | Purpose |
| --- | --- | --- |
| `@ispa-tech/element-react` | `2026.12.18` | The components |
| `@ispa-tech/element-css` | `2026.12.18` | Their styles; an exact peer of the React package |
| `@ispa-tech/element-tokens` | `^2026.12.18` | Design tokens for the Tailwind utilities of the layout |
| `react`, `react-dom` | `^19` | |
| `tailwindcss`, `@tailwindcss/vite` | `^4.3` | Layout utilities |
| `react-router` | `^8.5` | Only for `routed/` and its tests |

## Setup that a new project needs

1. In `src/style.css`, import `tailwindcss` and the tokens, then the `element-css` file of each component in use. Put the component files in `layer(components)`. They are plain compiled CSS, and outside a layer they would win over every Tailwind utility, so a class such as `mb-0` on a component would do nothing.
2. Give the built-in words of the components with `<IspaProvider t={...}>` when the page is not in English (see `src/main.tsx` and the `library` keys in `src/locales/vi.ts`).

## What differs from the Vue example, and why

| Part | Here | Reason |
| --- | --- | --- |
| Forms | Native `<form noValidate>`; `EditForm` checks the fields, `RecordDialog` decides when a message shows and focuses the first wrong field | The React package has no form component |
| Messages after a save | A dismissible `IAlert` in a live region, gone after 3 or 6 seconds | No toast or notification |
| Columns on a narrow screen | Chosen with `useMediaQuery` | `ITable` has no responsive columns and no column class |
| One page of results | `pagination={false}` | `ITable` has no option to hide a single page |
| Vietnamese built-in words | A `library` map in the example's locale files | No text packs |
| Discard dialog | Stands before the edit dialog in the JSX | When both close in one update, the focus is lost in the other order |
| `useListRows` | Takes the query as a value, not a function | React hooks run on every render |
| `useUrlQuery` | Reads its options once | They are constants |
| `useRowFocus` | Remembers what had the focus inside the list | React gives a function component no moment before a redraw |
| `RecordDialog` rules | `validate(draft)` returns a message per field; the children are a function of `{ draft, set, saving, invalid, errors, blur }` | No rule engine; React has no slots |
| Fake API `mode` | A small store with `value` and `subscribe` | No Vue `ref` |
| `name` and `email` rules | A name of spaces only is refused; an email needs `@` and a dot in the domain | Plain code, close to the Vue rules but not the same rule engine |

`useRowFocus` needs rows with a button that has `data-edit-id`.

## In an app with a router

The query lives in a `UrlSource` (`src/blocks/url-source.ts`): `read()` gives the search string, `write(search, 'push' | 'replace')` changes it, `subscribe(changed)` tells of Back, Forward and links. Without a `source` the History API is used, and nothing has to change for a screen without a router. The list does not import a router, so an app pays for one only when it has one.

With React Router, copy `routed/react-router-source.ts` and write `useUrlQuery({ ..., source: useReactRouterSource() })` in the element of the route. It works like this:

- A change shows at once and the router follows. When the router refuses it, the query goes back to the address, which costs one more request.
- A filter that is the same as the address adds no entry. Several changes in one go end at the last one.
- Leaving for another screen sends no request for the list.
- The scroll position belongs to the router: its scroll setting also runs when a filter or the page changes.
- A page that no longer exists is corrected through the router. If that answer comes while the router is still loading another screen, the correction wins over the way there.

`npm run dev:routed` opens the screen in a small app with two routes, and `npm run test:browser:routed` tests it in Chromium (port 5352). The router is a development dependency of this folder and is not in the normal build.

Not supported: rendering the whole screen on a server. The query itself can be made without a window (`tests/no-window.test.tsx`), with an empty query, the route of a memory history, or a source that reads the request. The rows are not loaded there and passed on.

## Gaps in the React package (2026.12.18)

- No form component: no rules, no submit handling, no focus on the first wrong field.
- No toast or notification.
- `ITable`: no responsive columns, no column `className`, no way to hide the pager for one page.
- No locale packs.
- Two stacked `IModal`s closed in one update return the focus in the order of the JSX. With the lower dialog first, the focus ends on the page body.
- The package README does not say to put the component styles in a cascade layer when the page uses Tailwind.

## Not verified

- The browser tests run in Chromium only, at 360, 390, 640, 768 and 1280px.
- The dark theme, screen readers, Safari and Firefox.
- The Vietnamese text has not been reviewed by a second reader.
