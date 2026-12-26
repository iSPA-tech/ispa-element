---
'@ispa-tech/element-tokens': patch
'@ispa-tech/element-core': patch
'@ispa-tech/element-vue': patch
'@ispa-tech/element-css': patch
'@ispa-tech/element-html': patch
'@ispa-tech/element-contracts': patch
'@ispa-tech/element-react-native': patch
---

One height and one radius for every form control.

A control is 32px high by default and 28px when compact (`size="sm"`). Buttons, text fields, selects, pickers, the number and colour inputs, the segmented control, pagination and chips read their height from the same tokens: `--control-h-xs` (24px), `--control-h-sm` (28px), `--control-h` (32px), `--control-h-md` (36px) and `--control-h-lg` (40px). A theme that changes one of them changes every control.

What changes for a page:

- `i-button` without `size` is 32px with 14px text (it was 28px with 12px text). Write `size="sm"` for the compact button.
- `i-segmented` has a `base` size, 32px, and it is the default (it was `md`, 36px).
- A chip is 32px with a mouse (28px at `sm`) and keeps 44px (36px at `sm`, with a 44px hit area) on a touch screen.
- Every control has the `rounded-md` corner, 6px: fields, addons, the cells of the one-time code, the ends of a radio button group and the segmented control.
- `i-tag` has no margin of its own. Put tags that sit side by side in a container with `gap` (`flex flex-wrap gap-2`).
- The tokens `--card-radius`, `--card-padding`, `--card-shadow`, `--button-radius`, `--button-h-sm` and `--button-h-md` are gone: nothing read them.

Blade: `x-ispa::button` and `x-ispa::segmented` take the same default size, and `x-ispa::popover` opens on click by default, as the contracts say. The CSS package compiles again: the full number behind a shortened count or statistic shows on focus without a class that looks at another element.

React Native: the generated theme tokens follow the tokens of this release.
