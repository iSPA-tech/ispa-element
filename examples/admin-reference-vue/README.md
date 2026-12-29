# Reference admin application (Vue 3, iSPA Element)

> **This is a reference application written by an agent with full access to the library's documentation. It is NOT one of the applications generated in the independent benchmark, and it must not be given to a measured agent as context.**

A small product administration: a dashboard, a product list, create and edit, delete, light and dark. It uses the published packages only (`@ispa-tech/element-vue` and `@ispa-tech/element-tokens` 2026.12.21). There is no backend; an in-memory fake API holds 47 invented products and a reload resets them. `../admin-reference-react` has the same scope in React.

## Run it

Node 22.12 or newer.

```sh
npm ci
npm run dev
npm run build                     # type check and production build
npx playwright install chromium   # once
npm run test:browser              # starts its own dev server on port 4461
```

The **Simulate** list in the header makes the fake server slow, fail to load, fail to save, or hold no data. "Unstable check" makes the SKU check rewrite a value on every run, so the form gives up with `outOfDate`. The mode applies to the next request: change a filter or open a screen to see it. `?simulate=fail-read` (or `empty`, ...) starts in a mode.

## What it shows

- Dashboard: stat tiles and recent activity, with loading, error with Retry, and empty states.
- List: search, category and status filters, server sorting and paging, the query in the address, row selection with bulk delete. The answer of an older request is dropped.
- Create and edit in a dialog, and on a full page (`/products/new`, `/products/:id`), from one `ProductForm`.
- Required, pattern and asynchronous rules; one request for a double click; a refusal of the server keeps the values and marks the field; `finishFailed` with `outOfDate: true` is told to the person.
- Delete with a popconfirm, bulk delete with `confirm()`; a failed delete keeps the question open.
- Sidebar on wide screens, drawer below 1024px; a theme button whose choice is stored.

## Library components used

`IActionBar`, `IAlert`, `IBreadcrumb`, `IButton`, `ICard`, `IConfirm` with `confirm()`, `IDrawer`, `IEmpty`, `IForm`, `IFormItem`, `IInput`, `IInputNumber`, `IModal`, `IPopconfirm`, `IResult`, `ISegmented`, `ISelect`, `ISkeleton`, `IStatStrip`, `IStatTile`, `ITable`, `ITag`, `ITextarea`, `IThemeSwitch`, `ITimeline`, `ITimelineItem`, `IToast` with `message`. Layout is Tailwind utilities; the shell is ported from Tailwind Plus "Sidebar with header". There is no hand-written CSS.

`src/domain.ts`, `src/fake-api.ts` and `e2e/app.e2e.ts` are identical to the React application; `e2e/parity.e2e.ts` fails when they differ.

## Known gaps

- No question before a dialog or a page with unsaved changes is left.
- A filter change does not move the focus, and a route change does not move it to the new heading.
- No chart: the dashboard has figures and a list only.
- English only. The browser tests run in Chromium only; screen readers were not tried.
- The components are imported by name, and the whole JavaScript is about 440 kB (142 kB gzip).
