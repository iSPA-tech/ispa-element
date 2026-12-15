---
id: breadcrumb
status: beta
summary: Trail of links from the home page to the current page, with the optional BreadcrumbList structured data for search engines.
anatomy: [root, list, item, link, current, separator, json-ld]
api:
  props:
    items: { type: array, default: [] }
    separator: { type: string, default: chevron, values: [chevron, slash] }
    jsonLd: { type: boolean, default: false }
    baseUrl: { type: string, default: '' }
    label: { type: string, default: '' }
  slots: []
  events: []
states: [idle, hover, focus-visible, current]
keyboard:
  - { keys: [Tab], action: move through the links in order }
aria:
  role: navigation
  attributes: [aria-label, aria-current]
motion: []
footprint: { width: fluid, height: '20px a line; wraps to more lines on a narrow screen, never scrolls sideways' }
strings:
  ispa.breadcrumb.label: Breadcrumb
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Breadcrumb

Show where the page sits in the site. `items` is an array of `{ label, href? }` from the home page down to the current
page. An item with an `href` is a link; the last item, or any item without an `href`, is the current page and is plain
text marked `aria-current="page"`.

- `separator`: `chevron` (default) or `slash`. The separator is decorative (`aria-hidden`), outside the link text.
- `label`: the accessible name of the navigation. Empty means the string `ispa.breadcrumb.label` ("Breadcrumb").
- `jsonLd`: also writes a `<script type="application/ld+json">` with a `BreadcrumbList` (`position` from 1, `name`,
  and `item` = `baseUrl` + `href`). The last item gets no `item` when it has no `href`. Turn it on only on pages where
  the trail is the real path; `baseUrl` must be the absolute origin (`https://example.com`) because search engines need
  absolute URLs. The JSON is escaped so a label can never close the script element.
- Vue only: an item may carry `to` instead of `href`; it then renders through the application's router link when the
  plugin option `router` is on.

The trail is a real ordered list of links, so it reads well without JavaScript and to assistive technology. It wraps on
a narrow screen (320px) and long labels are cut with an ellipsis (the full label stays in `title`).

There is no motion.
