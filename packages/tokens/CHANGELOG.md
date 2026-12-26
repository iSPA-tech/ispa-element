# @ispa-tech/element-tokens

## 2026.12.16

### Patch Changes

- f266767: A drawer slides in from the edge it is on, on every platform. On the right and at the bottom the slide was missing: opening moves the focus into the panel while that is still off the screen, and the browser scrolled the dark area to it, so the panel stood in its place from the start. The slide is now also there without `data-motion="expressive"`, and the panel stays solid while only the dark area fades in. The same change is in the Blade package.

## 2026.12.15

### Patch Changes

- 0876b42: The checkbox tick shows in an app that imports Tailwind as `important`: the draw animation now starts the stroke itself, and no utility holds the tick hidden.

## 2026.12.14

First stable release under the shared CalVer number; no change since 2026.12.13.

## 2026.12.13

First stable release under the shared CalVer number; no change since 2026.12.12.

## 2026.12.12

### Patch Changes

- b71a052: Avatar, in Vue and Blade: the disc behind the initials is there in dark mode. It had the colour of the page, so only the letters were left. It reads the new token `--color-avatar`: `--color-surface-sunken` in light mode, as before, and `base-600` in dark mode.

## 2026.12.11

### Patch Changes

- c7d6e1c: Fixes from the review of the media, content and time components: the carousel reports only positions it can reach, a
  ticker fed after mount loops, a failed image retries a new `src`, a sortable list can be reordered by pressing handles,
  and reduced motion no longer spins endless animations. The Blade views carry the same fixes.

## 2026.12.10

First stable release under the shared CalVer number; no change since 2026.12.9.

## 2026.12.9

First stable release under the shared CalVer number; no change since 2026.12.8.

## 2026.12.8

### Patch Changes

- dbb8fb2: The ticker (`i-ticker`, `<x-ispa::ticker>`) now moves at a steady pace: the new `speed` prop (pixels a second, default 60) sets how long one loop lasts from the measured width of the line, so a line of twenty items no longer runs three times faster than a line of three. `duration` now defaults to 0 and, when set above 0, replaces that measure. Core gains `marqueeSeconds(copyWidth, speed)`. Fixed: the `duration` of the ticker and of `i-logo-marquee` had no effect and every loop took 40s, because the tokens resolved `--animate-marquee` once on `:root`; it now sits in an `@theme inline` block and is read on the track.

## 2026.12.7

First stable release under the shared CalVer number; no change since 2026.12.6.

## 2026.12.6

First stable release under the shared CalVer number; no change since 2026.12.5.

## 2026.12.5

### Minor Changes

- 24866c8: `i-countdown` and `<x-ispa::countdown>` take `look="flip"`: each unit is a taller card with two `tabular-nums` digits, a hairline across the middle and the unit word below. The card keeps its size before the script runs and in the ended state, and the accessible text is unchanged (the cards stay `aria-hidden`). Under the expressive preset only the digit that changed turns in with `rotateX` and a perspective over 300ms (transform and opacity); calm and reduced motion change it at once. New token `--animate-flip`. The default look renders exactly as before.
- 9a66761: New `i-toggle-button` (and `<x-ispa::toggle-button>`, `ispaToggleButton` in `ispa-tech/element-blade`): a like, save or favourite button that stays pressed or not. It is a real button with `aria-pressed` and a name that never changes; the icon (`heart`, `bookmark` or `star`) fills when pressed, and an optional `count` keeps its width. While `loading` is on, presses are ignored, the button is `aria-busy` and keeps the focus, so the page can run its save and revert on a failure. Under the expressive preset the icon pops and six dots fly outward when the button is switched on. Tokens gain the `toggle-pop` and `toggle-burst` animations.

## 2026.12.4

### Minor Changes

- b4f2532: `i-button` and `<x-ispa::button>` take `done`: a check icon takes the place of the icon (or the spinner), the button gets `data-state="done"` and the success tone of its variant, the label stays, and a visually hidden "Done" is added after it. `done-for` (milliseconds) makes the button ask to clear it with `update:done` (Vue) or clear itself with the new `ispaButtonDone` script (Blade: `x-on:click="show()"`). Passing `done` or `done-for` reserves a fixed icon slot, so the width is the same when idle, loading and done; without them the button renders exactly as before. The check grows in under the expressive motion preset (new `--animate-icon-pop` token). New string `ispa.button.done`.

## 2026.12.3

### Minor Changes

- 4bcd35d: New `i-announcement-pill` (and `<x-ispa::announcement-pill>`): a small rounded link with a short "New" chip, one line of text and an arrow, for a release note above a page headline. The text is cut with an ellipsis on a narrow screen and the full text goes in `title` only while it is cut. Under `data-motion="expressive"` a light sheen crosses the pill twice and stops (new token `animate-pill-sheen`).

## 2026.12.2

### Minor Changes

- 1d18615: New `i-backdrop` (and `<x-ispa::backdrop>` in `ispa-tech/element-blade`): a decorative pattern behind a section, either a line grid, a dot grid or soft aurora colour, with an optional fade at the edges. It is drawn with CSS only. Under the expressive motion preset two beams travel along the grid and the aurora blobs drift (new `--animate-beam` and `--animate-aurora` tokens).
- d468e8d: `i-button` and `<x-ispa::button>` take a `glow` option for calls to action: a thin ring of light around an enabled button. It needs the expressive look preset, turns slowly under the expressive motion preset and stays still under reduced motion; without the presets the button renders exactly as before. New `--animate-spin-slow` token.
- e9db0b1: `i-tabs` and `<x-ispa::tabs>` take an `autoplay` option (and `interval`, default 6000 ms): the tabs move on by themselves, with a pause and play button after the tab bar and a thin timer under the chosen tab. A click or key press on the tab bar stops it for good, it waits while the pointer or the focus is in the panel and while the page is in the background, and it never runs under reduced motion. Without the option the tabs render exactly as before. New token `--animate-tab-timer`; the Alpine data component `ispaTabs` reads the same two options.
- 7ce1d0e: New `i-usage-meter` (and `<x-ispa::usage-meter>` in `ispa-tech/element-blade`): one bar split into labelled parts that shows how much of a limit is used, with a legend and a warning in words and an icon when the limit is near or reached. The track is a `meter`. The segments grow from the start edge under the expressive motion preset (new `--animate-grow-x` token).

## 2026.12.1

### Minor Changes

- 460f1c1: New `i-logo-marquee` (and `<x-ispa::logo-marquee>`, `ispaMarquee` in `ispa-tech/element-blade`): customer logos as a wrapped static grid by default, or an endless slow loop with `autoplay`, always with a pause button, paused on hover and focus, off under reduced motion. The track is written twice (the copy is `aria-hidden` and `inert`) so it needs no measuring. Tokens gain `--animate-marquee`.

## 2026.12.0

### Minor Changes

- 601ea0e: Add the opt-in expressive layer switches: the `expressive:` variant (under `data-motion="expressive"`, inert when the OS asks for reduced motion) and the `depth:` variant (under `data-look="expressive"`), the `--shadow-soft`, `--shadow-lift` and `--radius-card-x` tokens, the `pop-in`, `draw` and `count` animations, and a retuned glass colour. The expressive motion preset now uses 150ms fast and 240ms base durations. Nothing changes while the switches are off.
- b2886bb: The tokens no longer set names of Tailwind's default theme, so a site that imports them keeps its own fonts, shadows and `neutral-*` colours. The package's neutral ladder is now `--color-base-50` to `--color-base-950` (utilities `bg-base-100`, `text-base-500`). `--font-sans`, `--font-mono`, `--shadow-xs`, `--shadow-md`, `--shadow-lg` and the slate `--color-neutral-*` moved to the optional `@ispa-tech/element-tokens/admin.css`: import it after the tokens to keep the admin look. The switch icon uses `text-base-500`.

### Patch Changes

- c2d557c: Add the opt-in expressive layer to the controls and floating layers. Under `data-motion="expressive"` buttons press and lift, input focus rings grow in, the checkbox tick draws in, tabs and pagination get a sliding indicator, and floating panels (select, auto-complete, dropdown, popover, tooltip, popconfirm), modal, drawer, confirm, notification and toast animate in from their anchor or edge. Under `data-look="expressive"` filled buttons and floating panels get depth (soft shadow, frosted glass). The layer is inert under `prefers-reduced-motion: reduce`, and nothing changes while the switches are off. Tokens: the `drawer-in` animation.
- 2cfd8f5: Expressive layer for the table: row and selected-row tints fade, the active sort caret turns in, and a loading table shows skeleton rows (one page, at most ten) in place of the spinner overlay. Nothing changes without `data-motion="expressive"`. Adds the `animate-caret-turn` token.
- 30d454a: First v2 prerelease: design tokens with calm and expressive motion, the behavior contract schema and CLI, the framework-free core and the Vue plugin, resolver and class list.
- d6fe1b3: Phase 1: the admin components move into the package.
  
  - `element-vue`: `i-box`, `i-icon`, `i-button`, `i-count`, `i-stat-tile`, `i-stat-strip`, `i-attention-strip`, `i-chart`, `i-alert`, `i-badge`, `i-switch`, `i-segmented`, `i-toast` with the ant-design-vue compatible `message` and `useToast`, `i-empty`, `i-skeleton`, and the `./antd-theme` entry with `createAntdTheme`.
  - `element-core`: `countUp`, `odometerDigits`, `rovingKeys`, `measureIndicator`, `observeIndicator`, `createToastQueue`.
  - `element-contracts`: contracts for the fifteen components above.
  - `element-tokens`: the dark `--color-danger-ink` is `#f98080`, which reaches 4.5:1 on the dark danger fill.

## 2.0.0-next.4

### Patch Changes

- 2cfd8f5: Expressive layer for the table: row and selected-row tints fade, the active sort caret turns in, and a loading table shows skeleton rows (one page, at most ten) in place of the spinner overlay. Nothing changes without `data-motion="expressive"`. Adds the `animate-caret-turn` token.

## 2.0.0-next.3

### Minor Changes

- 601ea0e: Add the opt-in expressive layer switches: the `expressive:` variant (under `data-motion="expressive"`, inert when the OS asks for reduced motion) and the `depth:` variant (under `data-look="expressive"`), the `--shadow-soft`, `--shadow-lift` and `--radius-card-x` tokens, the `pop-in`, `draw` and `count` animations, and a retuned glass colour. The expressive motion preset now uses 150ms fast and 240ms base durations. Nothing changes while the switches are off.

### Patch Changes

- c2d557c: Add the opt-in expressive layer to the controls and floating layers. Under `data-motion="expressive"` buttons press and lift, input focus rings grow in, the checkbox tick draws in, tabs and pagination get a sliding indicator, and floating panels (select, auto-complete, dropdown, popover, tooltip, popconfirm), modal, drawer, confirm, notification and toast animate in from their anchor or edge. Under `data-look="expressive"` filled buttons and floating panels get depth (soft shadow, frosted glass). The layer is inert under `prefers-reduced-motion: reduce`, and nothing changes while the switches are off. Tokens: the `drawer-in` animation.

## 2.0.0-next.2

### Minor Changes

- b2886bb: The tokens no longer set names of Tailwind's default theme, so a site that imports them keeps its own fonts, shadows and `neutral-*` colours. The package's neutral ladder is now `--color-base-50` to `--color-base-950` (utilities `bg-base-100`, `text-base-500`). `--font-sans`, `--font-mono`, `--shadow-xs`, `--shadow-md`, `--shadow-lg` and the slate `--color-neutral-*` moved to the optional `@ispa-tech/element-tokens/admin.css`: import it after the tokens to keep the admin look. The switch icon uses `text-base-500`.

## 2.0.0-next.1

### Patch Changes

- 30d454a: First v2 prerelease: design tokens with calm and expressive motion, the behavior contract schema and CLI, the framework-free core and the Vue plugin, resolver and class list.
- d6fe1b3: Phase 1: the admin components move into the package.
  
  - `element-vue`: `i-box`, `i-icon`, `i-button`, `i-count`, `i-stat-tile`, `i-stat-strip`, `i-attention-strip`, `i-chart`, `i-alert`, `i-badge`, `i-switch`, `i-segmented`, `i-toast` with the ant-design-vue compatible `message` and `useToast`, `i-empty`, `i-skeleton`, and the `./antd-theme` entry with `createAntdTheme`.
  - `element-core`: `countUp`, `odometerDigits`, `rovingKeys`, `measureIndicator`, `observeIndicator`, `createToastQueue`.
  - `element-contracts`: contracts for the fifteen components above.
  - `element-tokens`: the dark `--color-danger-ink` is `#f98080`, which reaches 4.5:1 on the dark danger fill.
