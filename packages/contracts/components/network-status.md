---
id: network-status
status: beta
summary: A small bar that says when the connection is lost and for a moment when it is back.
anatomy: [root, bar, dot, message]
api:
  props:
    placement: { type: string, default: bottom, values: [top, bottom] }
  slots: []
  events: []
states: [online, offline, restored]
keyboard: []
aria:
  role: status
  attributes: [aria-hidden]
motion:
  - { part: bar, property: [opacity, translate], duration: base, curve: --ease-standard, reduced: appears at once }
footprint: { width: fluid, height: 'nothing while online; one or two lines of text while shown' }
strings:
  ispa.network-status.offline: You are offline. Changes may not be saved.
  ispa.network-status.online: Back online
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Network status

Inspired by Lucian UX/UI Prompt #091 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#091

Put it once in the layout of a page that saves data, such as an admin or a form. It uses the browser's `online` and
`offline` events and reads `navigator.onLine` when the page loads.

- `placement`: `bottom` (default) or `top`. The bar is fixed, one line wide on a wide screen and the full width minus
  16px on a narrow one. At the bottom it keeps clear of the device's safe area.
- Online at load: nothing is visible and nothing is announced. The `role="status"` element is already in the page, so
  the first change is spoken.
- Offline: the bar shows `ispa.network-status.offline` and `data-state` is `offline`. It stays until the connection
  returns.
- Back online after being offline: the bar shows `ispa.network-status.online` for 3 seconds, `data-state` is `restored`,
  then it goes away. Going offline again within those 3 seconds shows the offline text at once.
- The bar never takes focus and has nothing to press, so it never covers a keyboard path. The text wraps at 320px and
  with the text at 200%.
- The browser reports only that it has a network interface, not that a server can be reached. The text says changes
  "may" not be saved for that reason.

## Expressive

The bar slides in from the edge with a fade. The calm preset uses the same movement, and under reduced motion it
appears at once.
