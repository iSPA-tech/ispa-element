---
id: rating-summary
status: beta
summary: The average score, the number of reviews and a bar for each star level, optionally acting as a filter.
anatomy: [root, average, stars, count, row, label, track, fill, row-count]
api:
  props:
    average: { type: number, default: 0 }
    count: { type: number, default: 0 }
    distribution: { type: object, default: {} }
    max: { type: number, default: 5 }
    filterable: { type: boolean, default: false }
    modelValue: { type: number, default: null }
    jsonLd: { type: boolean, default: false }
    itemReviewed: { type: object, default: null }
    locale: { type: string, default: '' }
  slots: []
  events: [update:modelValue]
states: [default, hover, focus-visible, pressed]
keyboard:
  - { keys: [Tab], action: move between the star rows when they are filters }
  - { keys: [Enter, Space], action: 'filter by this star level, or clear it when it is already the filter' }
aria:
  role: img (the stars), button (a row, only when filterable)
  attributes: [aria-label, aria-pressed]
motion:
  - { part: fill, property: [scale], duration: slower, curve: --ease-smooth, reduced: 0ms }
footprint: { width: fluid, min_width: 240px, height: 'about 200px: the average, the stars, then five rows of 24px' }
strings:
  ispa.rating-summary.reviews: '{count} reviews'
  ispa.rating-summary.stars: '{n} stars'
  ispa.rating-summary.clear: Clear filter
  ispa.rating-summary.review: '{count} review'
  ispa.rating-summary.star: '{n} star'
  ispa.rating-summary.empty: No reviews yet
depends_on: [rate]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Rating summary

The block above a list of reviews: the average as a big number, read-only stars (half stars included), the review
count and one row for each star of `max`, from the best down to one, each with a bar and a count. With no reviews only
the empty stars and "No reviews yet" show.

- `average` and `count` are required. `distribution` is an object of review counts by star, for example
  `{ 5: 120, 4: 40, 3: 9, 2: 2, 1: 1 }`; a missing level counts as 0. The numbers are formatted with `locale`
  (default: the app locale), the average with one decimal. Numeric text ("70") counts as its number.
- `max` sets the stars, the best score and the number of rows (100 at most).
- A bar is `count of that level / count`, clamped between 0 and 1. A
  distribution that does not add up to `count` is allowed: it is shown as given and never overflows the track.
- It does **not** use `progress`: the bars are decoration beside a number, and each row is named by its label and
  count.
- `filterable` turns each row into a button with `aria-pressed`. A press selects that star level (`modelValue`,
  `update:modelValue`); pressing the active row clears it. The chosen row has a check mark. The component only reports the choice; the page filters
  the list.
- `jsonLd` adds `AggregateRating` structured data. It is written only when `jsonLd` is on, `itemReviewed`
  (`{ name, type? }`, `type` defaults to `Product`) is set **and** `count` is above 0.

## Expressive

Under `data-motion="expressive"` the bars ease to a new length over 500ms when the numbers change. Without it they
are drawn at their final length.
