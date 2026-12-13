# @ispa-tech/element-contracts

## 2.0.0-next.3

### Patch Changes

- d10dac5: The `a-empty` contract maps `description` to the `title` of `i-empty`, so a migrated empty state shows its one message once. The codemod leaves an element alone, and reports it, when `<script setup>` binds a name Vue would render for the new tag (an `iAlert` helper next to `<i-alert>`).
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

- 2dad2d4: The count contract describes the behavior on site pages (Alpine and Blade): a number below the fold counts up from zero when it scrolls into view.

## 2.0.0-next.1

### Minor Changes

- d6fe1b3: Phase 1: the admin components move into the package.
  
  - `element-vue`: `i-box`, `i-icon`, `i-button`, `i-count`, `i-stat-tile`, `i-stat-strip`, `i-attention-strip`, `i-chart`, `i-alert`, `i-badge`, `i-switch`, `i-segmented`, `i-toast` with the ant-design-vue compatible `message` and `useToast`, `i-empty`, `i-skeleton`, and the `./antd-theme` entry with `createAntdTheme`.
  - `element-core`: `countUp`, `odometerDigits`, `rovingKeys`, `measureIndicator`, `observeIndicator`, `createToastQueue`.
  - `element-contracts`: contracts for the fifteen components above.
  - `element-tokens`: the dark `--color-danger-ink` is `#f98080`, which reaches 4.5:1 on the dark danger fill.

### Patch Changes

- 30d454a: First v2 prerelease: design tokens with calm and expressive motion, the behavior contract schema and CLI, the framework-free core and the Vue plugin, resolver and class list.
