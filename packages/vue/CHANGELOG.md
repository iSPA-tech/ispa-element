# @ispa-tech/element-vue

## 2026.12.0

### Major Changes

- 6a9ce0e: Breaking: the `./antd-theme` entry (`createAntdTheme`) is removed, so the stable release carries nothing for Ant Design Vue. base-admin's compat bridge for hub module versions now builds its Ant Design theme itself.
- 115bd31: Breaking: the plugin option `provideFormItem` is removed. Nothing in the admin links another library's form control to an `i-form-item` any more. The `formField` option, which links element inputs to a foreign form item, is unchanged.

### Minor Changes

- a69d48f: `i-cascader` (one path or several, search, `changeOnSelect`, `fieldNames`; the tree logic is in core), `i-timeline` with `i-timeline-item`, `i-avatar` and `i-rate`, each with a contract that maps the ant-design tag (`a-cascader`, `a-timeline`, `a-timeline-item`, `a-avatar`, `a-rate`) for the codemod. Date and time picker cells now show a keyboard focus ring.
- 46db6b3: `i-tree` (a WAI-ARIA treeview with selection, checkboxes, lines, and children that load when a node opens), `i-slider` and `i-steps`, each with a contract that maps `a-tree`, `a-slider` and `a-steps` for the codemod. Core exports the tree and slider logic.
- fb8cbfc: `i-upload` (a button or, with `dragger`, a keyboard-usable drop zone; progress, errors and completion are announced in a live region; `v-model:fileList`, `beforeUpload`, `maxCount`, `accept`, `listType` text or picture) and `i-list` with `i-list-item` and `i-list-item-meta`. The contracts map `a-upload`, `a-upload-dragger`, `a-list`, `a-list-item` and `a-list-item-meta` for the codemod. Core exports `sendFile` and `acceptsFile`.
- 381fdcb: `i-button` (Vue and Blade) gains the `text` variant: ant-design's text button, with the full text colour, no edge and a soft fill on hover. The `a-button` mapping keeps `type="text"` as `text`, and a `type` ant-design does not know becomes `default`, as ant-design renders it: a value table may carry `'*'` for every value it does not list.
- 462f134: `i-checkbox`, `i-checkbox-group`, `i-radio`, `i-radio-group` and `i-radio-button`: native inputs with the element look. A radio group is one tab stop whose arrow keys move and choose; with `optionType="button"` or `i-radio-button` children it renders joined segments on the control scale, `outline` or `solid`.
  
  `i-button` (Vue and Blade) takes the ant-design-vue button styles: `link` and `dashed` variants, the `danger` and `ghost` modifiers, and an `icon` prop. Its contract has a `replaces` block for `a-button`: `type` becomes `variant`, `htmlType` becomes `native-type`, sizes go to the control scale, and a button without a size gets `size="base"`.
- da970d4: New `i-tabs` (with `i-tab-panel`), `i-card`, `i-collapse` (with `i-collapse-panel`) and `i-descriptions` (with `i-descriptions-item`), with `replaces` blocks for their antd tags. Panels take their id from the Vue `key`, as antd's do. Tabs move with the arrow keys, Home and End on one tab stop; an accordion keeps one panel open; descriptions take a number or antd's responsive column object. Footprints follow antd 4.2.6.
- 8509840: Date and time pickers on the element tokens: `i-date-picker` (date, week, month, quarter and year, with an optional time and presets), `i-range-picker`, `i-time-picker` and `i-time-range-picker`. The calendar is a WAI-ARIA grid, month and weekday names come from `Intl`, and a dayjs value comes back as dayjs while a string with `valueFormat` comes back as a string. `dayjs` is an optional peer. The contracts map `a-date-picker`, `a-range-picker`, `a-time-picker` and `a-time-range-picker` for the codemod. Core exports the calendar helpers.
- b00d379: Expressive layer for data display: cards lift on hover and soften under the depth switch, numbers in count, statistic and stat tile count up once when first seen, collapse panels fade in, and empty states pop in. Nothing changes without `data-motion="expressive"` or `data-look="expressive"`.
- c2d557c: Add the opt-in expressive layer to the controls and floating layers. Under `data-motion="expressive"` buttons press and lift, input focus rings grow in, the checkbox tick draws in, tabs and pagination get a sliding indicator, and floating panels (select, auto-complete, dropdown, popover, tooltip, popconfirm), modal, drawer, confirm, notification and toast animate in from their anchor or edge. Under `data-look="expressive"` filled buttons and floating panels get depth (soft shadow, frosted glass). The layer is inert under `prefers-reduced-motion: reduce`, and nothing changes while the switches are off. Tokens: the `drawer-in` animation.
- 2cfd8f5: Expressive layer for the table: row and selected-row tints fade, the active sort caret turns in, and a loading table shows skeleton rows (one page, at most ten) in place of the spinner overlay. Nothing changes without `data-motion="expressive"`. Adds the `animate-caret-turn` token.
- 27b0a03: Input family: `i-input` (text, password with a show and hide button, search with a search button; clear button, character count, prefix and suffix slots, addons), `i-textarea` (rows or `autoSize`) and `i-input-number` (limits, step, precision, formatter and parser). Every input reports change and blur to the form item around it through the new plugin option `formField`; with ant-design-vue forms, pass `Form.useInjectFormItemContext`.
  
  One height scale for every control: `xs` 26px, `sm` 28px, `base` 32px, `md` 36px, `lg` 40px. `i-button` gains `base`; the inputs default to it.
  
  Contracts: a `replaces` block may carry `values` (a value table per prop) and `adds` (attributes the new element gets), and `also_replaces` maps more antd tags to the same component. The codemod applies them: `a-input-password` becomes `<i-input type="password">`, and ant-design's `small`, `middle` and `large` become `xs`, `base` and `lg`.
- 190a4d6: New `i-modal` and `i-drawer` on a native modal dialog, with `replaces` blocks for `a-modal` and `a-drawer`. They keep antd's footprints (modal 520px wide, 100px from the top, 20px 24px padding; drawer 378px, header 16px 24px, body 24px), close on Escape and on the mask unless turned off, return the focus to the opener, stack when nested, and lock the page scroll once.
- c8c9f8b: `Modal.info`, `Modal.success`, `Modal.warning` and `Modal.error` raise the confirm dialog with one button, for a message to acknowledge, with the ant-design-vue signatures (`confirm` takes `okCancel: false` and `type`). The codemod moves a `Modal` import that uses them.
- c749665: Add `notification` with the `<i-notification />` host and `confirm` (also as `Modal.confirm`) with the `<i-confirm />` host, both with the ant-design-vue call signatures. `message` takes `onClose` as in ant-design-vue (third argument, second argument, or in the object form). The core toast queue calls `onClose` when a toast leaves. The toast, notification and confirm contracts carry `replaces` blocks for the codemod.
- 551bb6f: New `i-dropdown`, `i-menu` (with `i-menu-item` and `i-menu-divider`), `i-popover` and `i-pagination`, with `replaces` blocks for their antd tags. The dropdown opens on hover after 0.15s, on click or on the context menu, closes on an outside click, on Escape and after an item is chosen; the menu moves with the arrow keys, Home, End and type-ahead and reports `{ key, keyPath, domEvent }`; the pagination shows antd's page windows and emits `change(page, pageSize)`. Floating panels open inside an open dialog so a modal does not hide them.
- d6fe1b3: Phase 1: the admin components move into the package.
  
  - `element-vue`: `i-box`, `i-icon`, `i-button`, `i-count`, `i-stat-tile`, `i-stat-strip`, `i-attention-strip`, `i-chart`, `i-alert`, `i-badge`, `i-switch`, `i-segmented`, `i-toast` with the ant-design-vue compatible `message` and `useToast`, `i-empty`, `i-skeleton`, and the `./antd-theme` entry with `createAntdTheme`.
  - `element-core`: `countUp`, `odometerDigits`, `rovingKeys`, `measureIndicator`, `observeIndicator`, `createToastQueue`.
  - `element-contracts`: contracts for the fifteen components above.
  - `element-tokens`: the dark `--color-danger-ink` is `#f98080`, which reaches 4.5:1 on the dark danger fill.
- 7868b20: Add `pricing-toggle`, the first expressive component (ported from Lucian UX/UI Prompt #056, MIT): the contract, `i-pricing-toggle` for Vue, and the `ispaPricingToggle` data component for Alpine and the Blade component.
- f6fe750: Add `i-result`, `i-progress` and `i-statistic`, with `replaces` blocks for `a-result`, `a-progress` and `a-statistic`. The alert, skeleton and switch take the ant-design props their pages use, and their contracts carry `replaces` blocks: `i-alert` gets `message`, `description`, `showIcon`, the `action` slot and `error` as a name for `danger`; `i-skeleton` gets `paragraph`, `title`, `rows` and `active`; `i-switch` gets `loading`.
- 9f26842: `i-select` and `i-auto-complete`, on a new core `createListbox` (active option, keys, type-ahead and the window of rows for a long list).
  
  `i-select`: one value, `multiple` or `tags`; options from `options` (with `fieldNames` and groups) or from `i-select-option` and `i-select-opt-group` children; `showSearch` with `filterOption` and `optionFilterProp`; `allowClear`, `loading`, `notFoundContent`, `maxTagCount`, `labelInValue`, `tokenSeparators`; the `option`, `tagRender` and `notFoundContent` slots. The input is a combobox whose list is a listbox; above 200 options only the rows near the scroll position are in the document.
  
  `i-auto-complete`: a text field with suggestions; any text is a value.
  
  Both report change and blur to the form item through the `formField` plugin option, use the control height scale, and have `replaces` blocks for `a-select`, `a-select-option`, `a-select-opt-group` and `a-auto-complete`.
- 564c983: `i-switch` emits `toggle` (value, event) when a person toggles it. The codemod maps an ant-design-vue `@change` listener to `@toggle`, not to `@update:modelValue`: the normalisation on mount also emits `update:modelValue`, so a save handler there ran when the page opened.
- 0d40a7d: Add `i-tag`, `i-badge-count`, `i-divider` and `i-spin`, with `replaces` blocks for `a-tag`, `a-badge`, `a-divider` and `a-spin`.
- 0521547: Add `i-tooltip` and `i-popconfirm`, with `replaces` blocks for `a-tooltip` and `a-popconfirm`. Neither adds an element around its trigger. The core package gets `anchorTo`, which positions a floating element beside a trigger with `@floating-ui/dom` (flip, shift, updates on scroll and resize).

### Patch Changes

- 3bbd0e5: `i-alert` and `i-empty` keep the footprint of the Ant Design Vue 4 components they replace. An alert with a message is 40px high (it was 52px) and one with a title and a description is 88px, with no bottom margin. An empty state has a 100px image area, an 8px gap and a 22px title, 130px high with a title only (it was taller, with 32px of padding above and below). The Blade `x-ispa::alert` and `x-ispa::empty` get the same fix.
- a4a3382: A disabled primary button is grey, as Ant Design draws every disabled button (a loading one keeps its colour). New variants `solid-green`, `solid-cyan`, `solid-yellow`, `solid-indigo` (filled, white text) and `outline-green`, `outline-cyan` (white with a coloured edge that fills on hover) carry the admin's old colour buttons.
- a223f38: Buttons use the normal font weight for every variant, primary included, as Ant Design draws its buttons. They were semibold.
- a2aeab2: The `xs` control size is 24px high, as Ant Design's small (it was 26px). Buttons, inputs, input-numbers, selects, auto-completes and radio buttons at `xs` now sit at the same height as the small controls they replace, and the pagination's page-size select matches the 24px pagination row. 24px is also the WCAG 2.2 minimum target size. The Blade `x-ispa::button` at `xs` gets the same height.
- 51b01f0: An input, textarea or auto-complete with only a minimum or maximum width on it (`class="max-w-xs"`) stays full width inside that bound, as an Ant Design input does, instead of shrinking to its text. A select still drops its 120px minimum for a page's own width, minimum or maximum.
- e393a8e: Select, auto-complete, tooltip and popconfirm panels open inside an open dialog instead of the page body, so an `i-modal` or `i-drawer` (which sit in the browser's top layer) no longer hides them.
- b0fced6: i-form and i-form-item on async-validator, with ant-design's layouts, rules, ids and methods (`validate`, `validateFields`, `resetFields`, `clearValidate`, `scrollToField`). Element inputs link to the nearest i-form-item before the `formField` option; the new option `provideFormItem` links other libraries' controls. `Form.useForm` for state objects outside a form.
- b53950d: Form items keep ant-design's 24px bottom gap at zero specificity, so a margin class on the item wins and a parent's `space-y-*` replaces the gap (the last child keeps it), as with ant-design's layered styles.
- f009660: Form items in an `i-box` keep ant-design's 24px gap except the last one, and a horizontal item's control takes its content as its flex basis (ant-design's `flex: 1 1 auto`), so a control that does not fit beside its label wraps below it.
- 47dfa30: A horizontal form item's control column without a span flexes `1 1 auto` (ant-design's value) instead of `1 1 0`, so its row wraps when the control does not fit beside the label.
- 48f206e: A vertical form item's label is 22px tall, as in ant-design (it was 24px), so a vertical item is 62px with its control.
- bae8302: i-form and i-form-item take `labelSpacing` (`default` 8px, `tight` 4px, `none`) for the space under vertical labels, so the admin's tighter forms need no stylesheet rule.
- b53950d: A form sets ant-design's form text, 14px on 22px lines in the ink colour, at zero specificity, so inline controls in a form sit on the same lines as before.
- 32091ee: A radio or checkbox group takes the display the page gives it (`class="flex"`) instead of keeping its own inline-flex next to it; an empty inline group no longer leaves a blank line.
- 30d454a: First v2 prerelease: design tokens with calm and expressive motion, the behavior contract schema and CLI, the framework-free core and the Vue plugin, resolver and class list.
- 011c208: `i-modal` gets `fullscreen`, `i-drawer` gets `headerStyle`, `maskStyle`, `contentWrapperStyle` and `rootClassName`, `i-collapse-panel` gets `forceRender`, and `i-popover` gets `overlayClassName`, `overlayStyle` and `overlayInnerStyle`. The codemod now maps these Ant Design props instead of reporting them.
- 0db9e89: A modal `width` in percent (`width="50%"`) is a share of the viewport, as on Ant Design's modal, instead of a share of the padded layout around the panel (16px to 24px narrower before).
- e35f50a: Inputs, textareas, selects, number inputs, auto-completes, checkboxes and radios no longer show a second box on a page that styles native controls from its base layer (@tailwindcss/forms): the native control inside the field drops the border, the tick image, the 1rem font size and the focus ring that such a page gives it.
- 1bbd7c7: A radio group that the page stacks in a column (`class="flex flex-col"`) keeps its radios at the start edge, as Ant Design did. The group centred its radios on the cross axis, which in a column is horizontal, so every radio sat in the middle and the last one, which has no trailing margin, sat off the others' line.
- f82489d: `IspaElementResolver` has its own entry, `@ispa-tech/element-vue/resolver`, that loads in Node. A Vite config could not import it from the main entry, which reaches the components. The entry ships as ESM and CommonJS, so a `vite.config.js` in a project without `"type": "module"` can load it too. The main entry still exports it.
- 4dae693: `i-segmented` now has the footprint its contract states: 28px at `sm` and 36px at `md`, the heights of `i-button` sm and md. The track padding used to be added on top of the option height, so a group stood 8px taller than the buttons beside it. The Blade `x-ispa::segmented` gets the same fix.
- 42a684b: A select inside a form item takes the item's width however narrow it is, as an Ant Design select does: its 120px minimum applies only outside form items, so it no longer spills out of a narrow grid column.
- ef2fbcf: A select whose width comes from its content (in a toolbar row, or with only a minimum width) is as wide as its label or its minimum, as an Ant Design select is: its search input no longer adds a native input's default width.
- b53950d: A table column with `children` is a header group, as in ant-design: the group spans its columns over a second header row and the body draws the leaves.
- b53950d: A table that scrolls sideways no longer pads its empty row twice; the row is as tall as without scroll, as in ant-design.
- d95732e: More ant-design parity for tables and forms:
  - A sideways-scrolling table (`scroll.x` of `true` or `'max-content'` too) is never narrower than its box.
  - Its empty row keeps ant-design's 16px box, so a small or middle table's empty row is as tall as before.
  - A pagination `total` of 0 counts the records given.
  - Table and form text use ant-design's line height as a ratio (1.5714), so smaller text in a cell or a form keeps its own line height.
  - A select fills an `i-form-item` as it filled an ant-design form item.
- 31c144b: i-table on @tanstack/table-core with ant-design's column API: server and local sorting, row selection that survives a page change, expandable and tree rows, sticky fixed columns with an edge shadow, pagination, and the change(pagination, filters, sorter) event. i-empty (and the Blade empty) gain `simple`, the 70px look of an empty table.
- b1781bf: ant-design parity: a tree row's indent and expand button float as in ant-design, so block content in the first cell stays on the same line; a form item in an `i-box` takes the box's spacing and keeps no gap as its last child, as an ant-design item did; a horizontal item's row wraps as ant-design's does, so a label sits above a control that does not fit beside it; child-spacing classes on a form (`space-y-*`, `divide-*`, `*:` variants, `i-box`) also reach its items through the form's fieldset.
- b2886bb: The tokens no longer set names of Tailwind's default theme, so a site that imports them keeps its own fonts, shadows and `neutral-*` colours. The package's neutral ladder is now `--color-base-50` to `--color-base-950` (utilities `bg-base-100`, `text-base-500`). `--font-sans`, `--font-mono`, `--shadow-xs`, `--shadow-md`, `--shadow-lg` and the slate `--color-neutral-*` moved to the optional `@ispa-tech/element-tokens/admin.css`: import it after the tokens to keep the admin look. The switch icon uses `text-base-500`.
- ba12b6f: A modal or drawer `width` or `height` given as a string of digits (`width="480"`) is read as pixels, as Ant Design does. It used to be written as an invalid CSS length and ignored, so such drawers and modals fell back to another width.
- Updated dependencies [a69d48f]
- Updated dependencies [46db6b3]
- Updated dependencies [fb8cbfc]
- Updated dependencies [c66eb62]
- Updated dependencies [d06d10a]
- Updated dependencies [651b04c]
- Updated dependencies [8509840]
- Updated dependencies [b0fced6]
- Updated dependencies [30d454a]
- Updated dependencies [c749665]
- Updated dependencies [d6fe1b3]
- Updated dependencies [9f26842]
- Updated dependencies [31c144b]
- Updated dependencies [0521547]
  - @ispa-tech/element-core@2.0.0

## 2.0.0-next.17

### Minor Changes

- 2cfd8f5: Expressive layer for the table: row and selected-row tints fade, the active sort caret turns in, and a loading table shows skeleton rows (one page, at most ten) in place of the spinner overlay. Nothing changes without `data-motion="expressive"`. Adds the `animate-caret-turn` token.

## 2.0.0-next.16

### Patch Changes

- 47dfa30: A horizontal form item's control column without a span flexes `1 1 auto` (ant-design's value) instead of `1 1 0`, so its row wraps when the control does not fit beside the label.

## 2.0.0-next.15

### Patch Changes

- f009660: Form items in an `i-box` keep ant-design's 24px gap except the last one, and a horizontal item's control takes its content as its flex basis (ant-design's `flex: 1 1 auto`), so a control that does not fit beside its label wraps below it.

## 2.0.0-next.14

### Patch Changes

- b1781bf: ant-design parity: a tree row's indent and expand button float as in ant-design, so block content in the first cell stays on the same line; a form item in an `i-box` takes the box's spacing and keeps no gap as its last child, as an ant-design item did; a horizontal item's row wraps as ant-design's does, so a label sits above a control that does not fit beside it; child-spacing classes on a form (`space-y-*`, `divide-*`, `*:` variants, `i-box`) also reach its items through the form's fieldset.

## 2.0.0-next.13

### Minor Changes

- a69d48f: `i-cascader` (one path or several, search, `changeOnSelect`, `fieldNames`; the tree logic is in core), `i-timeline` with `i-timeline-item`, `i-avatar` and `i-rate`, each with a contract that maps the ant-design tag (`a-cascader`, `a-timeline`, `a-timeline-item`, `a-avatar`, `a-rate`) for the codemod. Date and time picker cells now show a keyboard focus ring.
- 46db6b3: `i-tree` (a WAI-ARIA treeview with selection, checkboxes, lines, and children that load when a node opens), `i-slider` and `i-steps`, each with a contract that maps `a-tree`, `a-slider` and `a-steps` for the codemod. Core exports the tree and slider logic.
- fb8cbfc: `i-upload` (a button or, with `dragger`, a keyboard-usable drop zone; progress, errors and completion are announced in a live region; `v-model:fileList`, `beforeUpload`, `maxCount`, `accept`, `listType` text or picture) and `i-list` with `i-list-item` and `i-list-item-meta`. The contracts map `a-upload`, `a-upload-dragger`, `a-list`, `a-list-item` and `a-list-item-meta` for the codemod. Core exports `sendFile` and `acceptsFile`.
- 8509840: Date and time pickers on the element tokens: `i-date-picker` (date, week, month, quarter and year, with an optional time and presets), `i-range-picker`, `i-time-picker` and `i-time-range-picker`. The calendar is a WAI-ARIA grid, month and weekday names come from `Intl`, and a dayjs value comes back as dayjs while a string with `valueFormat` comes back as a string. `dayjs` is an optional peer. The contracts map `a-date-picker`, `a-range-picker`, `a-time-picker` and `a-time-range-picker` for the codemod. Core exports the calendar helpers.

### Patch Changes

- d95732e: More ant-design parity for tables and forms:
  - A sideways-scrolling table (`scroll.x` of `true` or `'max-content'` too) is never narrower than its box.
  - Its empty row keeps ant-design's 16px box, so a small or middle table's empty row is as tall as before.
  - A pagination `total` of 0 counts the records given.
  - Table and form text use ant-design's line height as a ratio (1.5714), so smaller text in a cell or a form keeps its own line height.
  - A select fills an `i-form-item` as it filled an ant-design form item.
- Updated dependencies [a69d48f]
- Updated dependencies [46db6b3]
- Updated dependencies [fb8cbfc]
- Updated dependencies [8509840]
  - @ispa-tech/element-core@2.0.0-next.6

## 2.0.0-next.12

### Patch Changes

- 48f206e: A vertical form item's label is 22px tall, as in ant-design (it was 24px), so a vertical item is 62px with its control.

## 2.0.0-next.11

### Minor Changes

- b00d379: Expressive layer for data display: cards lift on hover and soften under the depth switch, numbers in count, statistic and stat tile count up once when first seen, collapse panels fade in, and empty states pop in. Nothing changes without `data-motion="expressive"` or `data-look="expressive"`.
- c2d557c: Add the opt-in expressive layer to the controls and floating layers. Under `data-motion="expressive"` buttons press and lift, input focus rings grow in, the checkbox tick draws in, tabs and pagination get a sliding indicator, and floating panels (select, auto-complete, dropdown, popover, tooltip, popconfirm), modal, drawer, confirm, notification and toast animate in from their anchor or edge. Under `data-look="expressive"` filled buttons and floating panels get depth (soft shadow, frosted glass). The layer is inert under `prefers-reduced-motion: reduce`, and nothing changes while the switches are off. Tokens: the `drawer-in` animation.

### Patch Changes

- b53950d: Form items keep ant-design's 24px bottom gap at zero specificity, so a margin class on the item wins and a parent's `space-y-*` replaces the gap (the last child keeps it), as with ant-design's layered styles.
- b53950d: A form sets ant-design's form text, 14px on 22px lines in the ink colour, at zero specificity, so inline controls in a form sit on the same lines as before.
- b53950d: A table column with `children` is a header group, as in ant-design: the group spans its columns over a second header row and the body draws the leaves.
- b53950d: A table that scrolls sideways no longer pads its empty row twice; the row is as tall as without scroll, as in ant-design.

## 2.0.0-next.10

### Patch Changes

- bae8302: i-form and i-form-item take `labelSpacing` (`default` 8px, `tight` 4px, `none`) for the space under vertical labels, so the admin's tighter forms need no stylesheet rule.

## 2.0.0-next.9

### Patch Changes

- b0fced6: i-form and i-form-item on async-validator, with ant-design's layouts, rules, ids and methods (`validate`, `validateFields`, `resetFields`, `clearValidate`, `scrollToField`). Element inputs link to the nearest i-form-item before the `formField` option; the new option `provideFormItem` links other libraries' controls. `Form.useForm` for state objects outside a form.
- 31c144b: i-table on @tanstack/table-core with ant-design's column API: server and local sorting, row selection that survives a page change, expandable and tree rows, sticky fixed columns with an edge shadow, pagination, and the change(pagination, filters, sorter) event. i-empty (and the Blade empty) gain `simple`, the 70px look of an empty table.
- Updated dependencies [b0fced6]
- Updated dependencies [31c144b]
  - @ispa-tech/element-core@2.0.0-next.5

## 2.0.0-next.8

### Patch Changes

- a4a3382: A disabled primary button is grey, as Ant Design draws every disabled button (a loading one keeps its colour). New variants `solid-green`, `solid-cyan`, `solid-yellow`, `solid-indigo` (filled, white text) and `outline-green`, `outline-cyan` (white with a coloured edge that fills on hover) carry the admin's old colour buttons.
- a223f38: Buttons use the normal font weight for every variant, primary included, as Ant Design draws its buttons. They were semibold.

## 2.0.0-next.7

### Patch Changes

- 0db9e89: A modal `width` in percent (`width="50%"`) is a share of the viewport, as on Ant Design's modal, instead of a share of the padded layout around the panel (16px to 24px narrower before).
- ba12b6f: A modal or drawer `width` or `height` given as a string of digits (`width="480"`) is read as pixels, as Ant Design does. It used to be written as an invalid CSS length and ignored, so such drawers and modals fell back to another width.

## 2.0.0-next.6

### Patch Changes

- a2aeab2: The `xs` control size is 24px high, as Ant Design's small (it was 26px). Buttons, inputs, input-numbers, selects, auto-completes and radio buttons at `xs` now sit at the same height as the small controls they replace, and the pagination's page-size select matches the 24px pagination row. 24px is also the WCAG 2.2 minimum target size. The Blade `x-ispa::button` at `xs` gets the same height.
- 011c208: `i-modal` gets `fullscreen`, `i-drawer` gets `headerStyle`, `maskStyle`, `contentWrapperStyle` and `rootClassName`, `i-collapse-panel` gets `forceRender`, and `i-popover` gets `overlayClassName`, `overlayStyle` and `overlayInnerStyle`. The codemod now maps these Ant Design props instead of reporting them.
- 1bbd7c7: A radio group that the page stacks in a column (`class="flex flex-col"`) keeps its radios at the start edge, as Ant Design did. The group centred its radios on the cross axis, which in a column is horizontal, so every radio sat in the middle and the last one, which has no trailing margin, sat off the others' line.

## 2.0.0-next.5

### Minor Changes

- da970d4: New `i-tabs` (with `i-tab-panel`), `i-card`, `i-collapse` (with `i-collapse-panel`) and `i-descriptions` (with `i-descriptions-item`), with `replaces` blocks for their antd tags. Panels take their id from the Vue `key`, as antd's do. Tabs move with the arrow keys, Home and End on one tab stop; an accordion keeps one panel open; descriptions take a number or antd's responsive column object. Footprints follow antd 4.2.6.
- 190a4d6: New `i-modal` and `i-drawer` on a native modal dialog, with `replaces` blocks for `a-modal` and `a-drawer`. They keep antd's footprints (modal 520px wide, 100px from the top, 20px 24px padding; drawer 378px, header 16px 24px, body 24px), close on Escape and on the mask unless turned off, return the focus to the opener, stack when nested, and lock the page scroll once.
- 551bb6f: New `i-dropdown`, `i-menu` (with `i-menu-item` and `i-menu-divider`), `i-popover` and `i-pagination`, with `replaces` blocks for their antd tags. The dropdown opens on hover after 0.15s, on click or on the context menu, closes on an outside click, on Escape and after an item is chosen; the menu moves with the arrow keys, Home, End and type-ahead and reports `{ key, keyPath, domEvent }`; the pagination shows antd's page windows and emits `change(page, pageSize)`. Floating panels open inside an open dialog so a modal does not hide them.

### Patch Changes

- 3bbd0e5: `i-alert` and `i-empty` keep the footprint of the Ant Design Vue 4 components they replace. An alert with a message is 40px high (it was 52px) and one with a title and a description is 88px, with no bottom margin. An empty state has a 100px image area, an 8px gap and a 22px title, 130px high with a title only (it was taller, with 32px of padding above and below). The Blade `x-ispa::alert` and `x-ispa::empty` get the same fix.
- 51b01f0: An input, textarea or auto-complete with only a minimum or maximum width on it (`class="max-w-xs"`) stays full width inside that bound, as an Ant Design input does, instead of shrinking to its text. A select still drops its 120px minimum for a page's own width, minimum or maximum.
- e393a8e: Select, auto-complete, tooltip and popconfirm panels open inside an open dialog instead of the page body, so an `i-modal` or `i-drawer` (which sit in the browser's top layer) no longer hides them.
- 32091ee: A radio or checkbox group takes the display the page gives it (`class="flex"`) instead of keeping its own inline-flex next to it; an empty inline group no longer leaves a blank line.
- e35f50a: Inputs, textareas, selects, number inputs, auto-completes, checkboxes and radios no longer show a second box on a page that styles native controls from its base layer (@tailwindcss/forms): the native control inside the field drops the border, the tick image, the 1rem font size and the focus ring that such a page gives it.
- 42a684b: A select inside a form item takes the item's width however narrow it is, as an Ant Design select does: its 120px minimum applies only outside form items, so it no longer spills out of a narrow grid column.
- ef2fbcf: A select whose width comes from its content (in a toolbar row, or with only a minimum width) is as wide as its label or its minimum, as an Ant Design select is: its search input no longer adds a native input's default width.
- Updated dependencies [d06d10a]
  - @ispa-tech/element-core@2.0.0-next.4

## 2.0.0-next.4

### Minor Changes

- 381fdcb: `i-button` (Vue and Blade) gains the `text` variant: ant-design's text button, with the full text colour, no edge and a soft fill on hover. The `a-button` mapping keeps `type="text"` as `text`, and a `type` ant-design does not know becomes `default`, as ant-design renders it: a value table may carry `'*'` for every value it does not list.
- 462f134: `i-checkbox`, `i-checkbox-group`, `i-radio`, `i-radio-group` and `i-radio-button`: native inputs with the element look. A radio group is one tab stop whose arrow keys move and choose; with `optionType="button"` or `i-radio-button` children it renders joined segments on the control scale, `outline` or `solid`.
  
  `i-button` (Vue and Blade) takes the ant-design-vue button styles: `link` and `dashed` variants, the `danger` and `ghost` modifiers, and an `icon` prop. Its contract has a `replaces` block for `a-button`: `type` becomes `variant`, `htmlType` becomes `native-type`, sizes go to the control scale, and a button without a size gets `size="base"`.
- 27b0a03: Input family: `i-input` (text, password with a show and hide button, search with a search button; clear button, character count, prefix and suffix slots, addons), `i-textarea` (rows or `autoSize`) and `i-input-number` (limits, step, precision, formatter and parser). Every input reports change and blur to the form item around it through the new plugin option `formField`; with ant-design-vue forms, pass `Form.useInjectFormItemContext`.
  
  One height scale for every control: `xs` 26px, `sm` 28px, `base` 32px, `md` 36px, `lg` 40px. `i-button` gains `base`; the inputs default to it.
  
  Contracts: a `replaces` block may carry `values` (a value table per prop) and `adds` (attributes the new element gets), and `also_replaces` maps more antd tags to the same component. The codemod applies them: `a-input-password` becomes `<i-input type="password">`, and ant-design's `small`, `middle` and `large` become `xs`, `base` and `lg`.
- 9f26842: `i-select` and `i-auto-complete`, on a new core `createListbox` (active option, keys, type-ahead and the window of rows for a long list).
  
  `i-select`: one value, `multiple` or `tags`; options from `options` (with `fieldNames` and groups) or from `i-select-option` and `i-select-opt-group` children; `showSearch` with `filterOption` and `optionFilterProp`; `allowClear`, `loading`, `notFoundContent`, `maxTagCount`, `labelInValue`, `tokenSeparators`; the `option`, `tagRender` and `notFoundContent` slots. The input is a combobox whose list is a listbox; above 200 options only the rows near the scroll position are in the document.
  
  `i-auto-complete`: a text field with suggestions; any text is a value.
  
  Both report change and blur to the form item through the `formField` plugin option, use the control height scale, and have `replaces` blocks for `a-select`, `a-select-option`, `a-select-opt-group` and `a-auto-complete`.

### Patch Changes

- 4dae693: `i-segmented` now has the footprint its contract states: 28px at `sm` and 36px at `md`, the heights of `i-button` sm and md. The track padding used to be added on top of the option height, so a group stood 8px taller than the buttons beside it. The Blade `x-ispa::segmented` gets the same fix.
- Updated dependencies [9f26842]
  - @ispa-tech/element-core@2.0.0-next.3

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
