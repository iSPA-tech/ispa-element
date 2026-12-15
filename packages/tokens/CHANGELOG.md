# @ispa-tech/element-tokens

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
