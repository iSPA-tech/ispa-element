# @ispa-tech/element-react

iSPA Element components for React 18 and later. The styles come compiled from `@ispa-tech/element-css`, so the page needs no Tailwind and no CSS reset. That makes the package fit for pages whose styles you do not control, such as a Mendix app.

The package has one component so far: `IBadge`.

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
| `IBadge` with the provider and what it uses of `element-core` | 3.0 KB | 1.3 KB |
| `element-css/badge.css` (not minified) | 2.9 KB | 0.9 KB |
| `element-css/tokens.css` (not minified, once per page) | 4.1 KB | 1.1 KB |
