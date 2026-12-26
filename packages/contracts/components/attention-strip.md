---
id: attention-strip
status: beta
summary: Panel that lists what needs the operator, one row per item with a count, a label and a link to where it is handled.
anatomy: [root, header, title, total, row, count, label, description, action, more]
api:
  props:
    items: { type: array, default: [] }
    max: { type: number, default: 6 }
  slots: []
  events: []
states: [idle, hover, focus-visible, empty]
keyboard:
  - { keys: [Tab], action: move to the next row's action link }
  - { keys: [Enter], action: 'follow the action link; on "Show N more": show the other rows' }
aria:
  role: list
  item_role: listitem
  attributes: [aria-labelledby]
motion: []
footprint: { width: fluid }
strings:
  text.dashboard.attention.title: Needs attention
  text.dashboard.attention.open: Handle
  text.dashboard.attention.more: 'Show {count} more'
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Attention strip

The first thing on a dashboard. It renders nothing when no row needs the operator.

## Item

```ts
{
  key: string            // stable id; also the translation key suffix for the label
  route: string | object // route name, or a route location object
  query?: object         // merged over the query of a route object
  count: number | true   // `true` is a yes/no condition, shown as "!"
  label?: string
  description?: string   // one line: what happens if this is left
  action?: string        // link text
  tone?: 'warning' | 'danger'
  primary?: boolean      // filled action link
}
```

## Which rows show

- Rows with a count of zero (or `false`) are left out.
- Danger rows come first, then higher counts; rows with the same weight keep their order. A flag weighs one.
- At most `max` rows show at first; a "Show N more" button shows the rest. The number in the header counts all rows.

## Strings

Strings go through the plugin's `t(key, fallback)`.

| Key | English fallback |
|---|---|
| `text.dashboard.attention.title` | Needs attention |
| `text.dashboard.attention.open` | Handle |
| `text.dashboard.attention.more` | Show {count} more |
| `text.dashboard.attention.<item.key>` | the item key in words, e.g. `posts_pending` gives "Posts pending" |

An item's own `label` and `action` win over `t`. Row labels belong to the module that reports the row, so the
application supplies them, as `label` or as a translation.

## Links

Same rule as the button. With the plugin option `router: true` and vue-router installed, the action is a
`RouterLink` to `{ name: route, query }`, or to the route object with the queries merged. Otherwise it is a plain
anchor whose `href` is `route` when `route` is a string that does not run code (`javascript:`).

## Accessibility

The panel is a `section` named by its title. Rows are a list. The count chip is read before the label, so a row
reads as "4, Posts awaiting review, Handle".
