# @ispa-tech/element-vue

## 2.0.0-next.3

### Minor Changes

- c8c9f8b: `Modal.info`, `Modal.success`, `Modal.warning` and `Modal.error` raise the confirm dialog with one button, for a message to acknowledge, with the ant-design-vue signatures (`confirm` takes `okCancel: false` and `type`). The codemod moves a `Modal` import that uses them.
- 564c983: `i-switch` emits `toggle` (value, event) when a person toggles it. The codemod maps an ant-design-vue `@change` listener to `@toggle`, not to `@update:modelValue`: the normalisation on mount also emits `update:modelValue`, so a save handler there ran when the page opened.

## 2.0.0-next.2

### Minor Changes

- c749665: Add `notification` with the `<i-notification />` host and `confirm` (also as `Modal.confirm`) with the `<i-confirm />` host, both with the ant-design-vue call signatures. `message` takes `onClose` as in ant-design-vue (third argument, second argument, or in the object form). The core toast queue calls `onClose` when a toast leaves. The toast, notification and confirm contracts carry `replaces` blocks for the codemod.
- 7868b20: Add `pricing-toggle`, the first expressive component (ported from Lucian UX/UI Prompt #056, MIT): the contract, `i-pricing-toggle` for Vue, and the `ispaPricingToggle` data component for Alpine and the Blade component.
- f6fe750: Add `i-result`, `i-progress` and `i-statistic`, with `replaces` blocks for `a-result`, `a-progress` and `a-statistic`. The alert, skeleton and switch take the ant-design props their pages use, and their contracts carry `replaces` blocks: `i-alert` gets `message`, `description`, `showIcon`, the `action` slot and `error` as a name for `danger`; `i-skeleton` gets `paragraph`, `title`, `rows` and `active`; `i-switch` gets `loading`.
- 0d40a7d: Add `i-tag`, `i-badge-count`, `i-divider` and `i-spin`, with `replaces` blocks for `a-tag`, `a-badge`, `a-divider` and `a-spin`.
- 0521547: Add `i-tooltip` and `i-popconfirm`, with `replaces` blocks for `a-tooltip` and `a-popconfirm`. Neither adds an element around its trigger. The core package gets `anchorTo`, which positions a floating element beside a trigger with `@floating-ui/dom` (flip, shift, updates on scroll and resize).

### Patch Changes

- f82489d: `IspaElementResolver` has its own entry, `@ispa-tech/element-vue/resolver`, that loads in Node. A Vite config could not import it from the main entry, which reaches the components. The entry ships as ESM and CommonJS, so a `vite.config.js` in a project without `"type": "module"` can load it too. The main entry still exports it.
- b2886bb: The tokens no longer set names of Tailwind's default theme, so a site that imports them keeps its own fonts, shadows and `neutral-*` colours. The package's neutral ladder is now `--color-base-50` to `--color-base-950` (utilities `bg-base-100`, `text-base-500`). `--font-sans`, `--font-mono`, `--shadow-xs`, `--shadow-md`, `--shadow-lg` and the slate `--color-neutral-*` moved to the optional `@ispa-tech/element-tokens/admin.css`: import it after the tokens to keep the admin look. The switch icon uses `text-base-500`.
- Updated dependencies [c66eb62]
- Updated dependencies [651b04c]
- Updated dependencies [c749665]
- Updated dependencies [0521547]
  - @ispa-tech/element-core@2.0.0-next.2

## 2.0.0-next.1

### Minor Changes

- d6fe1b3: Phase 1: the admin components move into the package.
  
  - `element-vue`: `i-box`, `i-icon`, `i-button`, `i-count`, `i-stat-tile`, `i-stat-strip`, `i-attention-strip`, `i-chart`, `i-alert`, `i-badge`, `i-switch`, `i-segmented`, `i-toast` with the ant-design-vue compatible `message` and `useToast`, `i-empty`, `i-skeleton`, and the `./antd-theme` entry with `createAntdTheme`.
  - `element-core`: `countUp`, `odometerDigits`, `rovingKeys`, `measureIndicator`, `observeIndicator`, `createToastQueue`.
  - `element-contracts`: contracts for the fifteen components above.
  - `element-tokens`: the dark `--color-danger-ink` is `#f98080`, which reaches 4.5:1 on the dark danger fill.

### Patch Changes

- 30d454a: First v2 prerelease: design tokens with calm and expressive motion, the behavior contract schema and CLI, the framework-free core and the Vue plugin, resolver and class list.
- Updated dependencies [30d454a]
- Updated dependencies [d6fe1b3]
  - @ispa-tech/element-core@2.0.0-next.1
