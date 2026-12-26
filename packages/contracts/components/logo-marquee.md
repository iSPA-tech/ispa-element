---
id: logo-marquee
status: beta
summary: A row of customer or partner logos, a wrapped static grid by default and an endless slow loop when autoplay is on, always with a pause control.
anatomy: [root, track, copy, pause-button]
api:
  props:
    autoplay: { type: boolean, default: false }
    duration: { type: number, default: 40 }
    direction: { type: string, default: left, values: [left, right] }
    pauseOnHover: { type: boolean, default: true }
    label: { type: string, default: '' }
    pauseLabel: { type: string, default: '' }
    playLabel: { type: string, default: '' }
  slots: [default]
  events: []
states: [playing, paused]
keyboard:
  - { keys: [Enter, Space], action: pause or play the loop }
aria:
  attributes: [aria-label, aria-hidden]
motion:
  - { part: track, property: [translate], duration: 'var(--marquee-duration), 40s by default', curve: linear, reduced: the loop is off and the logos show as a wrapped grid }
footprint: { width: fluid, height: 'the tallest logo; the loop never changes it' }
strings:
  ispa.logo-marquee.pause: Pause
  ispa.logo-marquee.play: Play
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Logo marquee

Customer and partner logos in one row. The default is calm: a centred grid that wraps, with no motion at all.

- The pause button swaps its name (pause or play); it has no `aria-pressed`.
- `autoplay` turns on the loop. It is off by default; when it is on, a pause button is always shown, and the loop also
  stops while the pointer is over it (`pauseOnHover`, default on) or a control inside it has the visible focus.
- The track is written twice so the loop causes no layout shift; in each copy the logos repeat until the set is at
  least as wide as the track. The second copy and the repeats are `aria-hidden` and `inert`, so a screen reader and the Tab key meet each logo once.
- `duration` is the seconds one full loop takes (default 40, slow on purpose). `direction` is `left` or `right`.
- `label` names the region for assistive technology. Give each logo real alternative text in the slot.
- Under reduced motion the loop is off, the second copy is hidden and the pause button is not shown: the visitor sees
  the static grid.

## Expressive

No change: the loop is the motion, and it is controlled by `autoplay`, not by the expressive preset.
