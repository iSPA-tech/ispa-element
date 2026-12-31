# @ispa-tech/element-react

iSPA Element components for React 18 and later. The styles come compiled from `@ispa-tech/element-css`, so the page needs no Tailwind and no CSS reset. That makes the package fit for pages whose styles you do not control, such as a Mendix app.

```bash
npm install --save-exact @ispa-tech/element-react @ispa-tech/element-css
```

`--save-exact` writes the exact version into `package.json`; commit the lockfile too. Versions are calendar dates, not semantic versions: a `^` range takes every later release of the year, including releases that change behaviour. The adapter also asks for exactly its own version of `@ispa-tech/element-css`. Upgrade both together, on purpose, after reading the [upgrade notes](https://element.ispa.tech/guides/upgrading).

A page that uses Tailwind CSS 4 for its own layout and wants utilities such as `bg-surface` and `text-ink` also installs `@ispa-tech/element-tokens` at the same version, and adds `@import "@ispa-tech/element-tokens";` after `@import "tailwindcss";`.

`message` and `confirm` need their host once, near the root of the application: `<IToast />` and `<IConfirm />`. Without a host nothing is shown, and the console says nothing. In TypeScript, type a column list that is written on its own as `ITableColumn<Row>[]`.

| Component | Files of `@ispa-tech/element-css` |
|---|---|
| `IActionBar` | `action-bar.css` |
| `IAlert` | `alert.css` |
| `IAttentionStrip` | `attention-strip.css` |
| `IAvatar` | `avatar.css` |
| `IAvatarGroup` | `avatar-group.css`, `avatar.css` |
| `IBadge` | `badge.css` |
| `IBadgeCount` | `badge-count.css` |
| `IBreadcrumb` | `breadcrumb.css` |
| `IButton` | `button.css` |
| `ICard` | `card.css`, and `skeleton.css` with `loading` |
| `ICheckbox`, `ICheckboxGroup` | `checkbox.css`, and `checkbox-group.css` for the group |
| `IChipGroup` | `chip-group.css`, `chip-group-item.css` |
| `ICollapse` | `collapse.css` |
| `IConfirm`, `confirm` | `confirm.css`, `button.css` |
| `ICopyButton` | `copy-button.css` |
| `ICount` | `count.css` |
| `ICountdown` | `countdown.css` |
| `IDatePicker` | `picker.css`, `picker-panel.css`, `picker-calendar.css`, `picker-cell.css`, `date-picker.css`, and `picker-time.css` and `picker-option.css` with `showTime` |
| `IDescriptions` | `descriptions.css` |
| `IDivider` | `divider.css` |
| `IDrawer` | `drawer.css` |
| `IEditableText` | `editable-text.css` |
| `IEmpty` | `empty.css` |
| `IFormItem` | `form-item.css` |
| `IInput` | `input.css` |
| `IInputNumber` | `input-number.css` |
| `ILightbox` | `lightbox.css` |
| `IModal` | `modal.css`, `button.css` |
| `IPagination` | `pagination.css`, `select.css` for the page sizes, `input.css` with `simple` |
| `IPopconfirm` | `popconfirm.css` |
| `IPopover` | `popover.css` |
| `IProgress` | `progress.css` for the line, `progress-ring.css` for the circle |
| `IQrCode` | `qr-code.css` |
| `IRadio`, `IRadioGroup` | `radio.css`, and `radio-group.css` for the group, `radio-card.css` for cards |
| `IRangePicker` | `picker.css`, `picker-panel.css`, `picker-calendar.css`, `picker-cell.css`, `range-picker.css`, and `picker-time.css` and `picker-option.css` with `showTime` |
| `IRate` | `rate.css` |
| `IRatingSummary` | `rating-summary.css` |
| `IReadMore` | `read-more.css` |
| `IResult` | `result.css` |
| `ISegmented` | `segmented.css` |
| `ISelect` | `select.css` |
| `ISkeleton` | `skeleton.css` |
| `ISlider` | `slider.css` |
| `ISpin` | `spin.css` |
| `IStatistic` | `statistic.css`, `count.css` |
| `IStatStrip` | `stat-strip.css`, `stat-tile.css` |
| `IStatTile` | `stat-tile.css` |
| `ISteps` | `steps.css`, `step.css` |
| `ISwitch` | `switch.css` |
| `ITable` | `table.css`, `checkbox.css`, `pagination.css`, `select.css`, `spin.css`, `empty.css` |
| `ITabs` | `tabs.css` |
| `ITag` | `tag.css` |
| `ITextarea` | `textarea.css` |
| `IThemeSwitch` | `theme-switch.css` |
| `ITimeline`, `ITimelineItem` | `timeline.css`, `timeline-item.css` |
| `ITimePicker` | `picker.css`, `picker-panel.css`, `picker-time.css`, `picker-option.css`, `time-picker.css` |
| `ITimeRangePicker` | `picker.css`, `picker-panel.css`, `picker-time.css`, `picker-option.css`, `time-range-picker.css` |
| `IToast`, `message` | `toast.css` |
| `IToggleButton` | `toggle-button.css` |
| `ITooltip` | `tooltip.css` |
| `ITree` | `tree.css`, `tree-node.css` |
| `IUsageMeter` | `usage-meter.css` |

Every component also needs `tokens.css`, once per page. `all.css` has everything in one file (39 KB gzip). The props are described in the types.

## Styles that follow the imports

`@ispa-tech/element-react/styled` has the same exports, and each component brings its own stylesheets. The page imports `tokens.css` and no other file, and gets the styles of the components it uses:

```tsx
import '@ispa-tech/element-css/tokens.css' // once per page
import { IButton, ITable } from '@ispa-tech/element-react/styled'
```

| Production build with Vite, gzip | `all.css` | `/styled` |
|---|---|---|
| One button | 35.0 kB | 3.6 kB |
| A form: input, select, date picker, checkbox, dialog, alert | 35.0 kB | 10.2 kB |
| The React starter, with the utilities of Tailwind | 39.6 kB | 19.0 kB |

The scripts keep their size, and a page that loads later brings only the styles that are not there yet. The components are the same ones, so both entries can stand in one application.

- The bundler must take CSS from packages. Vite and Next.js do. A test runner or a server that loads the package with Node.js itself does not: use the main entry there, or let the tool bundle the package (`ssr.noExternal` in Vite).
- Next.js with Turbopack leaves unused styles out. Next.js with webpack and esbuild on its own take the styles of every component: the page looks the same, and nothing is saved.
- The files come in without a cascade layer, as `all.css` does from a script. An application that needs utilities of Tailwind to win over the styles of a component keeps the imports in its own CSS file, `@import "@ispa-tech/element-css/button.css" layer(components);`, with the table above.

## Use

```tsx
import '@ispa-tech/element-css/tokens.css' // once per page
import '@ispa-tech/element-css/badge.css'
import { IBadge } from '@ispa-tech/element-react'

<IBadge variant="success">Paid</IBadge>
<IBadge variant="primary" dismissible onDismiss={() => remove(name)}>{name}</IBadge>
```

| Prop | Default | Meaning |
|---|---|---|
| `variant` | `default` | `default`, `secondary`, `primary`, `success`, `warning`, `danger`, `info` |
| `size` | `md` | `sm`, `md`, `lg` |
| `dot` | `false` | A leading dot in the text colour |
| `dismissible` | `false` | End with a remove button |
| `onDismiss`, `onClick` | | The remove button was pressed. The badge itself is not a control. The page takes the badge away. |

An unknown `variant` or `size` renders as the default, so a value can come straight from data. Other attributes (`id`, `title`, `style`, `data-*`) go to the badge.

```tsx
import '@ispa-tech/element-css/timeline.css'
import '@ispa-tech/element-css/timeline-item.css'
import { ITimeline, ITimelineItem } from '@ispa-tech/element-react'

<ITimeline aria-label="Order history">
  <ITimelineItem color="success">Payment received</ITimelineItem>
  <ITimelineItem color="#7c3aed">Shipped</ITimelineItem>
</ITimeline>
```

| Component | Prop | Default | Meaning |
|---|---|---|---|
| `ITimeline` | `progress` | `false` | The line fills and the items light up as the page is read, only below `data-motion="expressive"` and not for people who asked for less motion. Everywhere else all items are lit. |
| `ITimelineItem` | `color` | `blue` | `blue`, `green`, `red`, `gray`, `processing`, `success`, `warning`, `error`, or a hex or rgb colour. Not used with `progress`. |

## Check a form

There is no form component: the page keeps the form, checks it and gives `IFormItem` its `error`. The rules of the Vue form can be used for that. `validateValue` is in `@ispa-tech/element-core`; add that package to your own dependencies.

```tsx
import { validateValue } from '@ispa-tech/element-core'

const rules = [{ required: true, message: 'Enter your email' }, { type: 'email' as const, message: 'This is not an email address' }]
const { errors } = await validateValue(value, rules, { validateFirst: true })

<IFormItem label="Email" required error={errors[0]}><IInput name="email" /></IFormItem>
```

`apps/docs/src/react/form-item/validate.tsx` in the repository is a complete form: a check when the focus leaves a field, a check of every field on submit, the focus on the first error, and an error that comes from the server.

After Back the browser puts the old texts into the fields of server HTML and sends no event. A field with `value` gets the value of the page again; one with `defaultValue` keeps the text. A password manager can fill a login form before React has started: give those fields `defaultValue`, or none, and read them from the form (`new FormData(form)`), because React drops what stood in a field with `value`. React also copies `value` into the attribute of the same name, for a password too.

## Links and a router

A breadcrumb, a stat tile, an attention strip and a button with `href` draw a plain `<a href>`, which loads the page again in an application with a router. One handler around the screens gives those clicks to the router. A click for a new tab, a link to another site and a link that the router has handled itself stay as they are.

```tsx
import { routeLinks } from '@ispa-tech/element-react'
import { Outlet, useNavigate } from 'react-router'

export function Layout() {
  const navigate = useNavigate()
  return <main onClick={routeLinks(navigate)}><Outlet /></main>
}
```

An application in a folder writes the whole address in `href` (`/tasks/projects/4`) and says `routeLinks(navigate, { base: '/tasks/' })`; the router gets `/projects/4`.

## Next.js

The package works in the App Router as it is. `examples/next` in the repository is a small application.

```tsx
// app/layout.tsx
import '@ispa-tech/element-css/all.css'
```

- With `tokens.css` here and `@ispa-tech/element-react/styled` in the components, the page gets only the styles it uses (with Turbopack).
- Every component can stand in a server component, and its HTML is on the page before the script runs. A dialog that is open from the start and a drawer are drawn in the browser.
- `ICard`, `IDivider`, `IResult`, `IStatistic` and `IBadgeCount` send no script. The others are client components: `'use client'` is in their files.
- A function cannot go from a server component to a client component. A component with `onChange` or `render` therefore stands in a file of yours that starts with `'use client'`. So does `IspaProvider`, whose `t` is a function.
- A server action reads the fields by `name`: the text fields, the checkboxes and radios, `ISelect`, `ISwitch` (`on`, or nothing), `ISlider`, `IRate`, `ISegmented` and `IChipGroup` send their value, the number field and the pickers the text they show.
- The server does not know the time zone of the reader. `ICountdown` takes care of its date. A date picker takes a `Date` made of a day, `new Date(2027, 0, 15)`, not of a moment.

## Differences from the Vue package

- What Vue takes as a slot is a prop that takes React content: `title`, `extra`, `footer`, `action`, `actions`, `content`, `icon`, `chart`, `renderTitle`. The panels of `ICollapse` are the `items` list, with `header` and `content`.
- `value` with `onChange` replaces `v-model`. The number field, slider, rating, switch, segmented control, chips and pickers show the `value` they are given, so the page keeps it.
- `ISlider` also has `onChangeEnd`, called once when the pointer or the key is released. Use it to save.
- `open` of a drawer and a modal, and `value` of a date picker, belong to the page: change them in `onClose` and `onChange`. While a promise of `onOk` runs, a modal does not call `onClose` and `onCancel`: Cancel, the button in the corner, Escape and the dark area do nothing until it settles. The popover and the alert keep their state themselves when `open` is left out. So do the tree with each list of keys, the popconfirm, and the lightbox when `index` is left out.
- `sortOrder` of a table column (`ascend`, `descend` or `null`) makes the order of the table the page's: a press on a header calls `onChange` with the next order, and the page puts it back into the column. That is the way to keep the order in the address of a page or to set it from elsewhere. `defaultSortOrder` only gives the first order. Without both, the table keeps the order itself.
- `message` raises a short message from anywhere in the browser, and one `<IToast />` near the root of the application, inside `IspaProvider`, shows it: `message.success('Saved')`, `message.error('Could not save')` (it stays until it is dismissed), `message.loading({ content: 'Publishing', key: 'publish', duration: 0 })` and then `message.success({ content: 'Published', key: 'publish' })`. The content can be any React content; it is drawn by `IToast`, so it reads the contexts around that and not those of the caller. Each call returns the function that closes its message. `useToast()` returns the same `message`. On a server a call does nothing.
- `confirm({ title, content, okText, okType: 'danger', onOk, onCancel })` asks a question from anywhere in the browser, and one `<IConfirm />` near the root of the application, inside `IspaProvider`, shows it. A promise of `onOk` keeps OK busy; the dialog closes when it is fulfilled, and stays open when it is rejected, so show your own error and reject. That is a difference from `onOk` of a modal, where closing is the page's work. `confirmText` makes the person type a text first. The call returns `destroy()` and `update(options)`. The name is also that of a function of the browser: without the import, `confirm` is that one.
- `IThemeSwitch` puts the choice on `<html data-theme>` and keeps it in `localStorage['ispa.theme']`; `onChange` only tells of it. It shows a stored choice but does not apply it, so that nothing flashes: an application that is drawn in the browser calls `applyTheme(readTheme())` before `createRoot(…).render(…)`. Both are exported by `@ispa-tech/element-react` from 2026.12.26; in an earlier release, import them from `@ispa-tech/element-core` and add it to your own dependencies at the same version. A page from a server sets `data-theme` in a small script in `<head>`, before the styles; with React, give `<html>` `suppressHydrationWarning`, because the server does not know the theme.
- The toggle button and the editable text show a change at once, and take the value of the page when it changes. `onSave` of the editable text can return an error text, or a promise of one.
- `locale` of a stat strip is the one of its tiles.
- The tree shows a change of its data only when it gets a new array.
- The components that write numbers (`ICount`, `IStatistic`, `IRatingSummary`, `IUsageMeter`) take a `locale`, `en-US` by default.
- `ICard` has no `spotlight`. `IDatePicker` has no custom icon and takes no part in a form component, but has `readOnly`. Text that a picker refuses stops the form around it, and `onTextError` tells a page without one.

## Texts

The components have English texts. A provider replaces them:

```tsx
<IspaProvider t={(key, fallback) => texts[key] ?? fallback}>…</IspaProvider>
```

The keys are the same as in the Vue package, for example `ispa.badge.remove`.

## Dark mode

Set `class="dark"` or `data-theme="dark"` on `<html>` or on any element around the components.

## Mendix

The package needs React 18 or later as a peer. Mendix provides React itself: version 19.0 from Mendix 11.6 and 19.2 from 11.10. Keep `react` and `react-dom` out of the widget bundle.

Put `tokens.css` once in the theme of the app and import only the component files in the widgets.

## Size

Measured on 24 December 2026, minified, without React.

| File | Size | gzip |
|---|---|---|
| `IBadge` with what it uses of `element-core` | 2.6 KB | 1.2 KB |
| `ITimeline` and `ITimelineItem` with what they use of `element-core` | 5.7 KB | 2.5 KB |
| All components, with the QR code generator and the positioning library | 186 KB | 57 KB |
| `element-css/badge.css` | 3.0 KB | 0.9 KB |
| `element-css/timeline.css` and `timeline-item.css` | 2.7 KB | 0.9 KB |
| `element-css/tokens.css`, once per page | 4.1 KB | 1.1 KB |

The CSS files are not minified.
