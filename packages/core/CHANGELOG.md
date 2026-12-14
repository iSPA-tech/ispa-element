# @ispa-tech/element-core

## 2026.12.0

### Minor Changes

- a69d48f: `i-cascader` (one path or several, search, `changeOnSelect`, `fieldNames`; the tree logic is in core), `i-timeline` with `i-timeline-item`, `i-avatar` and `i-rate`, each with a contract that maps the ant-design tag (`a-cascader`, `a-timeline`, `a-timeline-item`, `a-avatar`, `a-rate`) for the codemod. Date and time picker cells now show a keyboard focus ring.
- 46db6b3: `i-tree` (a WAI-ARIA treeview with selection, checkboxes, lines, and children that load when a node opens), `i-slider` and `i-steps`, each with a contract that maps `a-tree`, `a-slider` and `a-steps` for the codemod. Core exports the tree and slider logic.
- fb8cbfc: `i-upload` (a button or, with `dragger`, a keyboard-usable drop zone; progress, errors and completion are announced in a live region; `v-model:fileList`, `beforeUpload`, `maxCount`, `accept`, `listType` text or picture) and `i-list` with `i-list-item` and `i-list-item-meta`. The contracts map `a-upload`, `a-upload-dragger`, `a-list`, `a-list-item` and `a-list-item-meta` for the codemod. Core exports `sendFile` and `acceptsFile`.
- c66eb62: First release of `@ispa-tech/element-alpine`: an Alpine.js 3 plugin with the directives `x-ispa-reveal` and `x-ispa-count`, the data components `ispaSegmented`, `ispaSwitch`, `ispaAlert` and `ispaToast`, the magic `$ispaToast`, and `dist/element-alpine.iife.js` for sites that load Alpine as a static script. The core package now exports `STATUS_ICONS` and `CLOSE_ICON`, so every adapter draws the same icons.
- 651b04c: Add `observeReveal`: calls back when an element scrolls into the viewport, and at once when it is already on screen, under reduced motion, or where IntersectionObserver is missing.
- 8509840: Date and time pickers on the element tokens: `i-date-picker` (date, week, month, quarter and year, with an optional time and presets), `i-range-picker`, `i-time-picker` and `i-time-range-picker`. The calendar is a WAI-ARIA grid, month and weekday names come from `Intl`, and a dayjs value comes back as dayjs while a string with `valueFormat` comes back as a string. `dayjs` is an optional peer. The contracts map `a-date-picker`, `a-range-picker`, `a-time-picker` and `a-time-range-picker` for the codemod. Core exports the calendar helpers.
- c749665: Add `notification` with the `<i-notification />` host and `confirm` (also as `Modal.confirm`) with the `<i-confirm />` host, both with the ant-design-vue call signatures. `message` takes `onClose` as in ant-design-vue (third argument, second argument, or in the object form). The core toast queue calls `onClose` when a toast leaves. The toast, notification and confirm contracts carry `replaces` blocks for the codemod.
- d6fe1b3: Phase 1: the admin components move into the package.
  
  - `element-vue`: `i-box`, `i-icon`, `i-button`, `i-count`, `i-stat-tile`, `i-stat-strip`, `i-attention-strip`, `i-chart`, `i-alert`, `i-badge`, `i-switch`, `i-segmented`, `i-toast` with the ant-design-vue compatible `message` and `useToast`, `i-empty`, `i-skeleton`, and the `./antd-theme` entry with `createAntdTheme`.
  - `element-core`: `countUp`, `odometerDigits`, `rovingKeys`, `measureIndicator`, `observeIndicator`, `createToastQueue`.
  - `element-contracts`: contracts for the fifteen components above.
  - `element-tokens`: the dark `--color-danger-ink` is `#f98080`, which reaches 4.5:1 on the dark danger fill.
- 9f26842: `i-select` and `i-auto-complete`, on a new core `createListbox` (active option, keys, type-ahead and the window of rows for a long list).
  
  `i-select`: one value, `multiple` or `tags`; options from `options` (with `fieldNames` and groups) or from `i-select-option` and `i-select-opt-group` children; `showSearch` with `filterOption` and `optionFilterProp`; `allowClear`, `loading`, `notFoundContent`, `maxTagCount`, `labelInValue`, `tokenSeparators`; the `option`, `tagRender` and `notFoundContent` slots. The input is a combobox whose list is a listbox; above 200 options only the rows near the scroll position are in the document.
  
  `i-auto-complete`: a text field with suggestions; any text is a value.
  
  Both report change and blur to the form item through the `formField` plugin option, use the control height scale, and have `replaces` blocks for `a-select`, `a-select-option`, `a-select-opt-group` and `a-auto-complete`.
- 0521547: Add `i-tooltip` and `i-popconfirm`, with `replaces` blocks for `a-tooltip` and `a-popconfirm`. Neither adds an element around its trigger. The core package gets `anchorTo`, which positions a floating element beside a trigger with `@floating-ui/dom` (flip, shift, updates on scroll and resize).

### Patch Changes

- d06d10a: Floating panels (popconfirm, tooltip, select and auto-complete lists) write their position as `!important`, so a page built with Tailwind's `important` mode no longer pins them to the top-left corner.
- b0fced6: i-form and i-form-item on async-validator, with ant-design's layouts, rules, ids and methods (`validate`, `validateFields`, `resetFields`, `clearValidate`, `scrollToField`). Element inputs link to the nearest i-form-item before the `formField` option; the new option `provideFormItem` links other libraries' controls. `Form.useForm` for state objects outside a form.
- 30d454a: First v2 prerelease: design tokens with calm and expressive motion, the behavior contract schema and CLI, the framework-free core and the Vue plugin, resolver and class list.
- 31c144b: i-table on @tanstack/table-core with ant-design's column API: server and local sorting, row selection that survives a page change, expandable and tree rows, sticky fixed columns with an edge shadow, pagination, and the change(pagination, filters, sorter) event. i-empty (and the Blade empty) gain `simple`, the 70px look of an empty table.

## 2.0.0-next.6

### Minor Changes

- a69d48f: `i-cascader` (one path or several, search, `changeOnSelect`, `fieldNames`; the tree logic is in core), `i-timeline` with `i-timeline-item`, `i-avatar` and `i-rate`, each with a contract that maps the ant-design tag (`a-cascader`, `a-timeline`, `a-timeline-item`, `a-avatar`, `a-rate`) for the codemod. Date and time picker cells now show a keyboard focus ring.
- 46db6b3: `i-tree` (a WAI-ARIA treeview with selection, checkboxes, lines, and children that load when a node opens), `i-slider` and `i-steps`, each with a contract that maps `a-tree`, `a-slider` and `a-steps` for the codemod. Core exports the tree and slider logic.
- fb8cbfc: `i-upload` (a button or, with `dragger`, a keyboard-usable drop zone; progress, errors and completion are announced in a live region; `v-model:fileList`, `beforeUpload`, `maxCount`, `accept`, `listType` text or picture) and `i-list` with `i-list-item` and `i-list-item-meta`. The contracts map `a-upload`, `a-upload-dragger`, `a-list`, `a-list-item` and `a-list-item-meta` for the codemod. Core exports `sendFile` and `acceptsFile`.
- 8509840: Date and time pickers on the element tokens: `i-date-picker` (date, week, month, quarter and year, with an optional time and presets), `i-range-picker`, `i-time-picker` and `i-time-range-picker`. The calendar is a WAI-ARIA grid, month and weekday names come from `Intl`, and a dayjs value comes back as dayjs while a string with `valueFormat` comes back as a string. `dayjs` is an optional peer. The contracts map `a-date-picker`, `a-range-picker`, `a-time-picker` and `a-time-range-picker` for the codemod. Core exports the calendar helpers.

## 2.0.0-next.5

### Patch Changes

- b0fced6: i-form and i-form-item on async-validator, with ant-design's layouts, rules, ids and methods (`validate`, `validateFields`, `resetFields`, `clearValidate`, `scrollToField`). Element inputs link to the nearest i-form-item before the `formField` option; the new option `provideFormItem` links other libraries' controls. `Form.useForm` for state objects outside a form.
- 31c144b: i-table on @tanstack/table-core with ant-design's column API: server and local sorting, row selection that survives a page change, expandable and tree rows, sticky fixed columns with an edge shadow, pagination, and the change(pagination, filters, sorter) event. i-empty (and the Blade empty) gain `simple`, the 70px look of an empty table.

## 2.0.0-next.4

### Patch Changes

- d06d10a: Floating panels (popconfirm, tooltip, select and auto-complete lists) write their position as `!important`, so a page built with Tailwind's `important` mode no longer pins them to the top-left corner.

## 2.0.0-next.3

### Minor Changes

- 9f26842: `i-select` and `i-auto-complete`, on a new core `createListbox` (active option, keys, type-ahead and the window of rows for a long list).
  
  `i-select`: one value, `multiple` or `tags`; options from `options` (with `fieldNames` and groups) or from `i-select-option` and `i-select-opt-group` children; `showSearch` with `filterOption` and `optionFilterProp`; `allowClear`, `loading`, `notFoundContent`, `maxTagCount`, `labelInValue`, `tokenSeparators`; the `option`, `tagRender` and `notFoundContent` slots. The input is a combobox whose list is a listbox; above 200 options only the rows near the scroll position are in the document.
  
  `i-auto-complete`: a text field with suggestions; any text is a value.
  
  Both report change and blur to the form item through the `formField` plugin option, use the control height scale, and have `replaces` blocks for `a-select`, `a-select-option`, `a-select-opt-group` and `a-auto-complete`.

## 2.0.0-next.2

### Minor Changes

- c66eb62: First release of `@ispa-tech/element-alpine`: an Alpine.js 3 plugin with the directives `x-ispa-reveal` and `x-ispa-count`, the data components `ispaSegmented`, `ispaSwitch`, `ispaAlert` and `ispaToast`, the magic `$ispaToast`, and `dist/element-alpine.iife.js` for sites that load Alpine as a static script. The core package now exports `STATUS_ICONS` and `CLOSE_ICON`, so every adapter draws the same icons.
- 651b04c: Add `observeReveal`: calls back when an element scrolls into the viewport, and at once when it is already on screen, under reduced motion, or where IntersectionObserver is missing.
- c749665: Add `notification` with the `<i-notification />` host and `confirm` (also as `Modal.confirm`) with the `<i-confirm />` host, both with the ant-design-vue call signatures. `message` takes `onClose` as in ant-design-vue (third argument, second argument, or in the object form). The core toast queue calls `onClose` when a toast leaves. The toast, notification and confirm contracts carry `replaces` blocks for the codemod.
- 0521547: Add `i-tooltip` and `i-popconfirm`, with `replaces` blocks for `a-tooltip` and `a-popconfirm`. Neither adds an element around its trigger. The core package gets `anchorTo`, which positions a floating element beside a trigger with `@floating-ui/dom` (flip, shift, updates on scroll and resize).

## 2.0.0-next.1

### Minor Changes

- d6fe1b3: Phase 1: the admin components move into the package.
  
  - `element-vue`: `i-box`, `i-icon`, `i-button`, `i-count`, `i-stat-tile`, `i-stat-strip`, `i-attention-strip`, `i-chart`, `i-alert`, `i-badge`, `i-switch`, `i-segmented`, `i-toast` with the ant-design-vue compatible `message` and `useToast`, `i-empty`, `i-skeleton`, and the `./antd-theme` entry with `createAntdTheme`.
  - `element-core`: `countUp`, `odometerDigits`, `rovingKeys`, `measureIndicator`, `observeIndicator`, `createToastQueue`.
  - `element-contracts`: contracts for the fifteen components above.
  - `element-tokens`: the dark `--color-danger-ink` is `#f98080`, which reaches 4.5:1 on the dark danger fill.

### Patch Changes

- 30d454a: First v2 prerelease: design tokens with calm and expressive motion, the behavior contract schema and CLI, the framework-free core and the Vue plugin, resolver and class list.
