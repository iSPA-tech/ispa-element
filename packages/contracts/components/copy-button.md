---
id: copy-button
status: beta
summary: A button that copies a value or the text of another element to the clipboard, then says so for a moment with a check mark and a spoken confirmation.
anatomy: [root, icon, label, live-region]
api:
  props:
    value: { type: string, default: '' }
    target: { type: string, default: '' }
    variant: { type: string, default: default, values: [default, primary, ghost] }
    size: { type: string, default: sm, values: [xs, sm, base, md, lg] }
    label: { type: string, default: '' }
    copiedLabel: { type: string, default: '' }
    failedLabel: { type: string, default: '' }
    timeout: { type: number, default: 2000 }
    disabled: { type: boolean, default: false }
  slots: [default]
  events: [copy, error]
states: [idle, hover, focus-visible, active, copied, failed, disabled]
keyboard:
  - { keys: [Enter, Space], action: copy }
aria:
  attributes: [aria-live]
motion:
  - { part: icon, property: [scale, opacity], duration: fast, curve: --ease-spring, reduced: swaps at once }
footprint: { width: fluid, height: 'the height of the chosen button size' }
strings:
  ispa.copy-button.copy: Copy
  ispa.copy-button.copied: Copied
  ispa.copy-button.failed: Copy failed, select the text
depends_on: [button, icon]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Copy button

For API keys, share links, install commands and code blocks: one press puts the text on the clipboard.

- `value`: the text to copy. Or `target`: a CSS selector; the text content of its first match is copied (use it for a
  code block that is already on the page). `value` wins when both are given.
- The visible label and icon change to `copiedLabel` ("Copied") and a check for `timeout` ms (default 2000), then go
  back. A second press during that time restarts the timer. The change is announced through an `aria-live="polite"`
  region, so it is not only visual.
- `variant` and `size` (default `sm`) are those of `button`; so is the height. The default slot replaces the visible label (an icon-only button must
  still pass `label`, which becomes its accessible name).
- Events: `copy` with the copied string; `error` when the browser refused or there was nothing to copy.
- An empty text (no `value` and a `target` that matches nothing) is a failure, and the clipboard is left as it was.

Clipboard access needs a secure context (HTTPS or localhost). Where `navigator.clipboard` is missing or refused, the
button tries the old `execCommand('copy')` route. When both fail, the button shows `failedLabel` ("Copy failed, select
the text"), its icon turns into a red cross, also when the default slot replaces the label, and, when there is a `target`, selects its text so the visitor can copy it by hand. Without a `target`, a read-only field
with the text shows, focused and selected, until the visitor leaves it.

## Expressive

Under `data-motion="expressive"` the icon swaps with a small scale and fade (150ms).
