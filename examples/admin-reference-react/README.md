# Reference admin application (React, iSPA Element)

> **This is a reference application written by an agent with full access to the library's documentation. It is NOT one of the applications generated in the independent benchmark, and it must not be given to a measured agent as context.**

The React version of `../admin-reference-vue`: a dashboard, a product list, create and edit, delete, light and dark. It uses the published packages only (`@ispa-tech/element-react`, `element-css` and `element-tokens` 2026.12.21). There is no backend; an in-memory fake API holds 47 invented products and a reload resets them.

## Run it

Node 22.12 or newer.

```sh
npm ci
npm run dev
npm run build                     # type check and production build
npx playwright install chromium   # once
npm run test:browser              # starts its own dev server on port 4462
```

The **Simulate** list in the header makes the fake server slow, fail to load, fail to save, or hold no data. The mode applies to the next request: change a filter or open a screen to see it. `?simulate=fail-read` (or `empty`, ...) starts in a mode.

## What it shows

The same as the Vue application, except the `outOfDate` case, which needs the Vue form.

## Library components used

`IActionBar`, `IAlert`, `IBreadcrumb`, `IButton`, `ICard`, `IDrawer`, `IEmpty`, `IFormItem`, `IInput`, `IInputNumber`, `IModal`, `IPopconfirm`, `IResult`, `ISegmented`, `ISelect`, `ISkeleton`, `IStatStrip`, `IStatTile`, `ITable`, `ITag`, `ITextarea`, `ITimeline`, `ITimelineItem`. Layout is Tailwind utilities; the shell is ported from Tailwind Plus "Sidebar with header". There is no hand-written CSS.

## Written here because the React package lacks it

| Need | Here |
| --- | --- |
| Form, rules, asynchronous check, focus on the first error | A native `<form>` in `ProductForm.tsx` |
| Toast | `components/notify.tsx`, alerts in a live region |
| `confirm()` | An `IModal` with its own footer |
| Theme switch | `components/ThemeToggle.tsx` on the theme functions of `element-core` |
| Responsive table columns | `use-media-query.ts` |

## Known gaps

- The sort mark of the table is not restored from the address, because `ITable` takes no sort order. The rows are sorted correctly.
- Every row checkbox is named "Select row".
- The currency sign of the "Stock value" tile stands after the figure (the Vue package puts it before).
- No question before a dialog or a page with unsaved changes is left.
- English only. The browser tests run in Chromium only; screen readers were not tried.
