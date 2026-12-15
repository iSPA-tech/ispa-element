---
id: progress
status: beta
summary: How far a task has come, as a line or a ring, with the percentage beside it.
anatomy: [root, track, bar, info]
api:
  props:
    percent: { type: number, default: 0 }
    type: { type: string, default: line, values: [line, circle] }
    status: { type: string, default: normal, values: [normal, active, success, exception] }
    showInfo: { type: boolean, default: true }
    size: { type: string, default: default, values: [default, small] }
    strokeColor: { type: string, default: '', values: ['', primary, success, warning, danger, info] }
  slots: []
  events: []
states: [idle, success, exception]
keyboard: []
aria:
  role: progressbar
  attributes: [aria-valuenow, aria-valuemin, aria-valuemax, aria-label]
motion:
  - part: bar
    property: [translate, stroke-dashoffset]
    duration: slow
    curve: smooth
    reduced: jumps to the new value
footprint: { width: fluid, height: '8px line, 6px small line, 120px circle, 80px small circle' }
strings:
  ispa.progress.label: Progress
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-progress
  props: { percent: percent, type: type, status: status, showInfo: showInfo, size: size }
  unsupported: [strokeColor, trailColor, strokeWidth, strokeLinecap, steps, format, width, success]
---

# Progress

The ant-design `a-progress`, as a line or a circle.

- `percent` is clamped to 0..100. At 100 the bar turns to the success colour.
- `status`: `exception` uses the danger colour; `success` the success colour; `active` and `normal` the primary.
- `strokeColor` takes a token name only (`primary`, `success`, `warning`, `danger`, `info`): colours come from
  the tokens. A page that passed a hex colour to ant-design is listed by the codemod, to be fixed by hand.
- `showInfo` shows the percentage: after the line, or in the middle of the circle.
- The line's fill is as wide as the track and slides back by the part not done (`--gap`), so a new value animates
  `translate`, never `width`; the track clips it. Right to left, it slides the other way.

Give it a name with `aria-label` ("Upload", "Storage used"). Without one it is named by the string
`ispa.progress.label`.
