---
'@ispa-tech/element-tokens': patch
'@ispa-tech/element-core': patch
'@ispa-tech/element-vue': patch
'@ispa-tech/element-css': patch
'@ispa-tech/element-contracts': patch
'@ispa-tech/element-react-native': patch
---

Second round of the design review: sizes, danger, numeric columns, message limits and picker drafts.

These behaviours are in the Vue package only. The other platforms keep their current behaviour until the Vue build has been checked on the admin.

What changes for a page:

- Sizes: `i-segmented` takes `xs` (24px) and `lg` (40px) next to `sm`, `base` and `md`, so every sized control has the same five heights. An unknown size is `base`, also on `i-button`.
- Danger: write `danger` on a button. `variant="danger"` still works and is deprecated; `tone-danger` draws its soft red fill.
- Tables: a column with `numeric: true` is right aligned and uses tabular figures, header included.
- Toasts: at most 3 on screen, 2 below 640px. Notifications: at most 5, 3 below 640px. The rest wait in a queue. A message that is already on screen is not shown twice: its item counts the repeats (`×2`). Pass `merge: false` to show it again. An item with a key, an action or a loading state never merges.
- A button that is loading does not submit its form, whether by a click, by Enter in a field or by `requestSubmit`. A loading `i-toggle-button` ignores a press and says `aria-disabled`.
- `i-time-range-picker` no longer swaps an end that is before the start. It keeps both times, marks the range and disables OK. Add `auto-swap` for the old behaviour, or `allow-overnight` when the range may pass midnight.
- Pickers: a choice in the panel is a draft. OK commits it; Escape and a click outside drop it; leaving by Tab commits a complete, valid draft. A date range without a time still commits on the second click, and a preset commits at once.
- `i-modal` and `i-confirm` stay open and usable when the OK request fails.
- The drawer opens with the motion tokens (`--transition-duration-slow`, `--ease-smooth`) and does not animate under reduced motion.
- The tokens `--tile-radius`, `--tile-stripe`, `--tile-padding`, `--tile-shadow`, `--chip-radius` and `--focus-ring` are gone: nothing read them.

React Native: the generated theme tokens follow the tokens of this release.
