# @ispa-tech/element-codemod

## 2026.12.28

First stable release under the shared CalVer number; no change since 2026.12.27.

## 2026.12.27

First stable release under the shared CalVer number; no change since 2026.12.26.

## 2026.12.26

### Minor Changes

- 8506354: New commands `check`, `upgrade`, `verify` and `undo` keep the iSPA Element version of a project and its workspaces in step. `upgrade --version 2027.1.1` pins dependencies and devDependencies, has a dry run and migration notes, and can be undone. It runs no install: it prints the command of the package manager. Peer ranges, Composer and Flutter are only reported.

### Patch Changes

- 82c2c93: The npm page of each package links to the documentation and to the issue tracker.

## 2026.12.25

First stable release under the shared CalVer number; no change since 2026.12.24.

## 2026.12.24

First stable release under the shared CalVer number; no change since 2026.12.23.

## 2026.12.23

First stable release under the shared CalVer number; no change since 2026.12.22.

## 2026.12.22

First stable release under the shared CalVer number; no change since 2026.12.21.

## 2026.12.21

First stable release under the shared CalVer number; no change since 2026.12.19.

## 2026.12.19

First stable release under the shared CalVer number; no change since 2026.12.18.

## 2026.12.18

First stable release under the shared CalVer number; no change since 2026.12.17.

## 2026.12.17

First stable release under the shared CalVer number; no change since 2026.12.16.

## 2026.12.16

First stable release under the shared CalVer number; no change since 2026.12.15.

## 2026.12.15

First stable release under the shared CalVer number; no change since 2026.12.14.

## 2026.12.14

First stable release under the shared CalVer number; no change since 2026.12.13.

## 2026.12.13

First stable release under the shared CalVer number; no change since 2026.12.12.

## 2026.12.12

First stable release under the shared CalVer number; no change since 2026.12.11.

## 2026.12.11

First stable release under the shared CalVer number; no change since 2026.12.10.

## 2026.12.10

First stable release under the shared CalVer number; no change since 2026.12.9.

## 2026.12.9

First stable release under the shared CalVer number; no change since 2026.12.8.

## 2026.12.8

First stable release under the shared CalVer number; no change since 2026.12.7.

## 2026.12.7

First stable release under the shared CalVer number; no change since 2026.12.6.

## 2026.12.6

First stable release under the shared CalVer number; no change since 2026.12.5.

## 2026.12.5

First stable release under the shared CalVer number; no change since 2026.12.4.

## 2026.12.4

First stable release under the shared CalVer number; no change since 2026.12.3.

## 2026.12.3

### Patch Changes

- f08ab11: The mappings now ship inside the codemod as `mappings.json`, with the migration notes in its README, instead of being read from the contracts. The rewrite output is the same. `--contracts <dir>` is now `--mappings <file>`, and `loadRules(file?)` takes a path to a mappings file.

## 2026.12.2

### Patch Changes

- Updated dependencies [b9adcc5]
- Updated dependencies [1d18615]
- Updated dependencies [d468e8d]
- Updated dependencies [89d7745]
- Updated dependencies [d21496c]
- Updated dependencies [3a31f20]
- Updated dependencies [9daced7]
- Updated dependencies [51a57e8]
- Updated dependencies [e0eeb72]
- Updated dependencies [e9db0b1]
- Updated dependencies [34e78b3]
- Updated dependencies [7ce1d0e]
  - @ispa-tech/element-contracts@2026.12.2

## 2026.12.1

### Patch Changes

- Updated dependencies [6e496ba]
- Updated dependencies [56314ec]
- Updated dependencies [a412723]
- Updated dependencies [111005e]
- Updated dependencies [75eb92c]
- Updated dependencies [f972add]
- Updated dependencies [a7841d7]
- Updated dependencies [43e4593]
- Updated dependencies [460f1c1]
- Updated dependencies [13bc28e]
- Updated dependencies [a5de321]
- Updated dependencies [315343c]
- Updated dependencies [87e372b]
- Updated dependencies [f972add]
- Updated dependencies [7cb51a5]
  - @ispa-tech/element-contracts@2026.12.1

## 2026.12.0

### Minor Changes

- 783b135: First release of `@ispa-tech/element-codemod`: `element-codemod inventory` counts Ant Design Vue elements with their attributes, events and slots, and `element-codemod rewrite` turns the elements and imports that the contracts map into element components, leaving every use it cannot map untouched and reported.
- 16cd0e5: The codemod rewrites antd layout tags to a `div` with Tailwind utilities: `a-space` (inline-flex, gap from `size`, `direction`, `wrap`, `align`), `a-row` (24-column grid, `gutter` as gap) and `a-col` (`span`, `offset` and the responsive spans at antd's breakpoints). A dynamic value, an unknown attribute and the `a-layout` page shell are reported for a person.
- 27b0a03: Input family: `i-input` (text, password with a show and hide button, search with a search button; clear button, character count, prefix and suffix slots, addons), `i-textarea` (rows or `autoSize`) and `i-input-number` (limits, step, precision, formatter and parser). Every input reports change and blur to the form item around it through the new plugin option `formField`; with ant-design-vue forms, pass `Form.useInjectFormItemContext`.
  
  One height scale for every control: `xs` 26px, `sm` 28px, `base` 32px, `md` 36px, `lg` 40px. `i-button` gains `base`; the inputs default to it.
  
  Contracts: a `replaces` block may carry `values` (a value table per prop) and `adds` (attributes the new element gets), and `also_replaces` maps more antd tags to the same component. The codemod applies them: `a-input-password` becomes `<i-input type="password">`, and ant-design's `small`, `middle` and `large` become `xs`, `base` and `lg`.

### Patch Changes

- 381fdcb: `i-button` (Vue and Blade) gains the `text` variant: ant-design's text button, with the full text colour, no edge and a soft fill on hover. The `a-button` mapping keeps `type="text"` as `text`, and a `type` ant-design does not know becomes `default`, as ant-design renders it: a value table may carry `'*'` for every value it does not list.
- 462f134: `i-checkbox`, `i-checkbox-group`, `i-radio`, `i-radio-group` and `i-radio-button`: native inputs with the element look. A radio group is one tab stop whose arrow keys move and choose; with `optionType="button"` or `i-radio-button` children it renders joined segments on the control scale, `outline` or `solid`.
  
  `i-button` (Vue and Blade) takes the ant-design-vue button styles: `link` and `dashed` variants, the `danger` and `ghost` modifiers, and an `icon` prop. Its contract has a `replaces` block for `a-button`: `type` becomes `variant`, `htmlType` becomes `native-type`, sizes go to the control scale, and a button without a size gets `size="base"`.
- 08cdb23: A bound value goes through a contract's value table only where it is a value of the expression: the whole expression, a branch of a ternary, or a fallback after `||` or `??`. A literal that is compared or passed to a call stays as it is. Before, `:type="status === 'pending' ? 'primary' : 'default'"` came out with `'pending'` replaced by the table's catch-all value.
- d10dac5: The `a-empty` contract maps `description` to the `title` of `i-empty`, so a migrated empty state shows its one message once. The codemod leaves an element alone, and reports it, when `<script setup>` binds a name Vue would render for the new tag (an `iAlert` helper next to `<i-alert>`).
- c8c9f8b: `Modal.info`, `Modal.success`, `Modal.warning` and `Modal.error` raise the confirm dialog with one button, for a message to acknowledge, with the ant-design-vue signatures (`confirm` takes `okCancel: false` and `type`). The codemod moves a `Modal` import that uses them.
- 9f26842: `i-select` and `i-auto-complete`, on a new core `createListbox` (active option, keys, type-ahead and the window of rows for a long list).
  
  `i-select`: one value, `multiple` or `tags`; options from `options` (with `fieldNames` and groups) or from `i-select-option` and `i-select-opt-group` children; `showSearch` with `filterOption` and `optionFilterProp`; `allowClear`, `loading`, `notFoundContent`, `maxTagCount`, `labelInValue`, `tokenSeparators`; the `option`, `tagRender` and `notFoundContent` slots. The input is a combobox whose list is a listbox; above 200 options only the rows near the scroll position are in the document.
  
  `i-auto-complete`: a text field with suggestions; any text is a value.
  
  Both report change and blur to the form item through the `formField` plugin option, use the control height scale, and have `replaces` blocks for `a-select`, `a-select-option`, `a-select-opt-group` and `a-auto-complete`.
- 564c983: `i-switch` emits `toggle` (value, event) when a person toggles it. The codemod maps an ant-design-vue `@change` listener to `@toggle`, not to `@update:modelValue`: the normalisation on mount also emits `update:modelValue`, so a save handler there ran when the page opened.
- Updated dependencies [a69d48f]
- Updated dependencies [46db6b3]
- Updated dependencies [fb8cbfc]
- Updated dependencies [a4a3382]
- Updated dependencies [381fdcb]
- Updated dependencies [462f134]
- Updated dependencies [d10dac5]
- Updated dependencies [da970d4]
- Updated dependencies [a2aeab2]
- Updated dependencies [2dad2d4]
- Updated dependencies [8509840]
- Updated dependencies [b0fced6]
- Updated dependencies [48f206e]
- Updated dependencies [bae8302]
- Updated dependencies [30d454a]
- Updated dependencies [27b0a03]
- Updated dependencies [190a4d6]
- Updated dependencies [011c208]
- Updated dependencies [c8c9f8b]
- Updated dependencies [c749665]
- Updated dependencies [551bb6f]
- Updated dependencies [d6fe1b3]
- Updated dependencies [7868b20]
- Updated dependencies [f6fe750]
- Updated dependencies [9f26842]
- Updated dependencies [564c983]
- Updated dependencies [b53950d]
- Updated dependencies [31c144b]
- Updated dependencies [0d40a7d]
- Updated dependencies [0521547]
  - @ispa-tech/element-contracts@2.0.0

## 2.0.0-next.11

### Patch Changes

- Updated dependencies [a69d48f]
- Updated dependencies [46db6b3]
- Updated dependencies [fb8cbfc]
- Updated dependencies [8509840]
  - @ispa-tech/element-contracts@2.0.0-next.12

## 2.0.0-next.10

### Patch Changes

- Updated dependencies [48f206e]
  - @ispa-tech/element-contracts@2.0.0-next.11

## 2.0.0-next.9

### Patch Changes

- Updated dependencies [b53950d]
  - @ispa-tech/element-contracts@2.0.0-next.10

## 2.0.0-next.8

### Patch Changes

- Updated dependencies [bae8302]
  - @ispa-tech/element-contracts@2.0.0-next.9

## 2.0.0-next.7

### Patch Changes

- Updated dependencies [b0fced6]
- Updated dependencies [31c144b]
  - @ispa-tech/element-contracts@2.0.0-next.8

## 2.0.0-next.6

### Patch Changes

- Updated dependencies [a4a3382]
  - @ispa-tech/element-contracts@2.0.0-next.7

## 2.0.0-next.5

### Patch Changes

- Updated dependencies [a2aeab2]
- Updated dependencies [011c208]
  - @ispa-tech/element-contracts@2.0.0-next.6

## 2.0.0-next.4

### Minor Changes

- 16cd0e5: The codemod rewrites antd layout tags to a `div` with Tailwind utilities: `a-space` (inline-flex, gap from `size`, `direction`, `wrap`, `align`), `a-row` (24-column grid, `gutter` as gap) and `a-col` (`span`, `offset` and the responsive spans at antd's breakpoints). A dynamic value, an unknown attribute and the `a-layout` page shell are reported for a person.

### Patch Changes

- 08cdb23: A bound value goes through a contract's value table only where it is a value of the expression: the whole expression, a branch of a ternary, or a fallback after `||` or `??`. A literal that is compared or passed to a call stays as it is. Before, `:type="status === 'pending' ? 'primary' : 'default'"` came out with `'pending'` replaced by the table's catch-all value.
- Updated dependencies [da970d4]
- Updated dependencies [190a4d6]
- Updated dependencies [551bb6f]
  - @ispa-tech/element-contracts@2.0.0-next.5

## 2.0.0-next.3

### Minor Changes

- 27b0a03: Input family: `i-input` (text, password with a show and hide button, search with a search button; clear button, character count, prefix and suffix slots, addons), `i-textarea` (rows or `autoSize`) and `i-input-number` (limits, step, precision, formatter and parser). Every input reports change and blur to the form item around it through the new plugin option `formField`; with ant-design-vue forms, pass `Form.useInjectFormItemContext`.
  
  One height scale for every control: `xs` 26px, `sm` 28px, `base` 32px, `md` 36px, `lg` 40px. `i-button` gains `base`; the inputs default to it.
  
  Contracts: a `replaces` block may carry `values` (a value table per prop) and `adds` (attributes the new element gets), and `also_replaces` maps more antd tags to the same component. The codemod applies them: `a-input-password` becomes `<i-input type="password">`, and ant-design's `small`, `middle` and `large` become `xs`, `base` and `lg`.

### Patch Changes

- 381fdcb: `i-button` (Vue and Blade) gains the `text` variant: ant-design's text button, with the full text colour, no edge and a soft fill on hover. The `a-button` mapping keeps `type="text"` as `text`, and a `type` ant-design does not know becomes `default`, as ant-design renders it: a value table may carry `'*'` for every value it does not list.
- 462f134: `i-checkbox`, `i-checkbox-group`, `i-radio`, `i-radio-group` and `i-radio-button`: native inputs with the element look. A radio group is one tab stop whose arrow keys move and choose; with `optionType="button"` or `i-radio-button` children it renders joined segments on the control scale, `outline` or `solid`.
  
  `i-button` (Vue and Blade) takes the ant-design-vue button styles: `link` and `dashed` variants, the `danger` and `ghost` modifiers, and an `icon` prop. Its contract has a `replaces` block for `a-button`: `type` becomes `variant`, `htmlType` becomes `native-type`, sizes go to the control scale, and a button without a size gets `size="base"`.
- 9f26842: `i-select` and `i-auto-complete`, on a new core `createListbox` (active option, keys, type-ahead and the window of rows for a long list).
  
  `i-select`: one value, `multiple` or `tags`; options from `options` (with `fieldNames` and groups) or from `i-select-option` and `i-select-opt-group` children; `showSearch` with `filterOption` and `optionFilterProp`; `allowClear`, `loading`, `notFoundContent`, `maxTagCount`, `labelInValue`, `tokenSeparators`; the `option`, `tagRender` and `notFoundContent` slots. The input is a combobox whose list is a listbox; above 200 options only the rows near the scroll position are in the document.
  
  `i-auto-complete`: a text field with suggestions; any text is a value.
  
  Both report change and blur to the form item through the `formField` plugin option, use the control height scale, and have `replaces` blocks for `a-select`, `a-select-option`, `a-select-opt-group` and `a-auto-complete`.
- Updated dependencies [381fdcb]
- Updated dependencies [462f134]
- Updated dependencies [27b0a03]
- Updated dependencies [9f26842]
  - @ispa-tech/element-contracts@2.0.0-next.4

## 2.0.0-next.2

### Patch Changes

- d10dac5: The `a-empty` contract maps `description` to the `title` of `i-empty`, so a migrated empty state shows its one message once. The codemod leaves an element alone, and reports it, when `<script setup>` binds a name Vue would render for the new tag (an `iAlert` helper next to `<i-alert>`).
- c8c9f8b: `Modal.info`, `Modal.success`, `Modal.warning` and `Modal.error` raise the confirm dialog with one button, for a message to acknowledge, with the ant-design-vue signatures (`confirm` takes `okCancel: false` and `type`). The codemod moves a `Modal` import that uses them.
- 564c983: `i-switch` emits `toggle` (value, event) when a person toggles it. The codemod maps an ant-design-vue `@change` listener to `@toggle`, not to `@update:modelValue`: the normalisation on mount also emits `update:modelValue`, so a save handler there ran when the page opened.
- Updated dependencies [d10dac5]
- Updated dependencies [c8c9f8b]
- Updated dependencies [564c983]
  - @ispa-tech/element-contracts@2.0.0-next.3

## 2.0.0-next.1

### Minor Changes

- 783b135: First release of `@ispa-tech/element-codemod`: `element-codemod inventory` counts Ant Design Vue elements with their attributes, events and slots, and `element-codemod rewrite` turns the elements and imports that the contracts map into element components, leaving every use it cannot map untouched and reported.

### Patch Changes

- Updated dependencies [2dad2d4]
- Updated dependencies [c749665]
- Updated dependencies [7868b20]
- Updated dependencies [f6fe750]
- Updated dependencies [0d40a7d]
- Updated dependencies [0521547]
  - @ispa-tech/element-contracts@2.0.0-next.2
