# @ispa-tech/element-react

iSPA Element components for React 18 and later. The styles come compiled from `@ispa-tech/element-css`, so the page needs no Tailwind and no CSS reset. That makes the package fit for pages whose styles you do not control, such as a Mendix app.

The package has `IBadge`, `ITimeline` and `ITimelineItem` so far.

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

## Texts

The components have English texts. A provider replaces them:

```tsx
<IspaProvider t={(key, fallback) => texts[key] ?? fallback}>…</IspaProvider>
```

The keys are the same as in the Vue package, for example `ispa.badge.remove`.

## Dark mode

Set `class="dark"` or `data-theme="dark"` on `<html>` or on any element around the components.

## Mendix

The package needs React 18 or later as a peer. Mendix provides React itself: version 19.0 from Mendix 11.6 and 19.2 from 11.10. Keep React out of the widget bundle.

Put `tokens.css` once in the theme of the app and import only the component files in the widgets.

## Size

Measured on 23 December 2026, minified, without React.

| File | Size | gzip |
|---|---|---|
| `IBadge` with what it uses of `element-core` | 2.8 KB | 1.2 KB |
| `ITimeline` and `ITimelineItem` with what they use of `element-core` | 6.6 KB | 2.6 KB |
| `element-css/badge.css` | 2.9 KB | 0.9 KB |
| `element-css/timeline.css` and `timeline-item.css` | 2.7 KB | 0.9 KB |
| `element-css/tokens.css`, once per page | 4.1 KB | 1.1 KB |

The CSS files are not minified.
