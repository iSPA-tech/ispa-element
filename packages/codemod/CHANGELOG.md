# @ispa-tech/element-codemod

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
