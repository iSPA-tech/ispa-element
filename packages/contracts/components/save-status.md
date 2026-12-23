---
id: save-status
status: beta
summary: A small line that says whether a form or document is saving, saved or failed, with a retry button after a failure.
anatomy: [root, icon, text, retry]
api:
  props:
    state: { type: string, default: idle, values: [idle, saving, saved, error] }
    savedAt: { type: string, default: '' }
    locale: { type: string, default: '' }
  slots: []
  events: [retry]
states: [idle, saving, saved, error]
keyboard:
  - { keys: [Enter, Space], action: press the Retry button }
aria:
  role: status
  attributes: [aria-hidden]
motion:
  - { part: icon, property: [opacity], duration: base, curve: --ease-standard, reduced: changes at once }
  - { part: icon, property: [rotate], duration: slower, curve: linear, reduced: static }
footprint: { width: fluid, height: 'one line of text; the same in every state, with nothing visible in idle' }
strings:
  ispa.save-status.saving: Saving…
  ispa.save-status.saved: Saved
  ispa.save-status.saved-at: Saved {time}
  ispa.save-status.error: Could not save
  ispa.save-status.retry: Retry
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Save status

Inspired by Lucian UX/UI Prompt #355 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#355

For an autosaving form or editor. It sits next to the title or the actions and always takes one line.

- `idle`: nothing is visible, but the element stays in the page, so its live region exists before the first change.
- `saving`: a small spinning icon and "Saving…".
- `saved`: a check icon and "Saved". With `savedAt` (an ISO string or a Date) the text is "Saved 2 minutes ago", the time
  from `Intl.RelativeTimeFormat` with `locale` (empty takes the app locale; `vi_VN` counts as `vi-VN`), refreshed once a
  minute while shown.
- `error`: an icon in the danger colour, "Could not save" and a Retry text button. Pressing it fires `retry`; the Blade
  view raises `ispa-save-status-retry` on the root.
- One `role="status"` element holds the text of `saved` and `error` only. The `saving` text is visible but hidden from
  assistive technology (`aria-hidden`), so a screen reader does not say "Saving…" on every autosave.
- The Blade view also listens for the window event `ispa-save-status` with `detail: { id, state, savedAt? }`, so a page
  script can drive it. The root needs an `id` for that; an event for another `id` is ignored.

## Expressive

The icon spins only while saving and is still under reduced motion. A change of state fades the icon and text in.
