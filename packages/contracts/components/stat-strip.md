---
id: stat-strip
status: beta
summary: One bordered band of stat tiles separated by hairlines, for overview pages.
anatomy: [root]
api:
  props:
    cols: { type: number, default: 6, values: [2, 3, 4, 5, 6] }
  slots: [default]
  events: []
states: [idle]
keyboard: []
aria:
  attributes: []
motion: []
footprint: { width: fluid }
strings: {}
depends_on: [stat-tile]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Stat strip

A grid of `i-stat-tile` cells in one container. Each cell draws its right and bottom edge; the strip clips the
outer ones. Tiles inside drop their own border and radius.

## Columns

`cols` is the most columns at the widest breakpoint. With fewer tiles there are as many columns as tiles (two at
least), so no empty cell shows.
An unknown value behaves as 6.

| `cols` | Phone | From `sm` | From `lg` | From `xl` |
|---|---|---|---|---|
| 2 | 2 | 2 | 2 | 2 |
| 3 | 1 | 3 | 3 | 3 |
| 4 | 2 | 2 | 4 | 4 |
| 5 | 2 | 3 | 3 | 5 |
| 6 | 2 | 3 | 3 | 6 |

On the two-column phone layout, an odd last tile spans both columns.

The examples live with the stat tile: `stat-tile/strip`.
