# @ispa-tech/element-alpine

## 2026.12.0

### Minor Changes

- 1c3569f: Every element component that has a contract and a Vue adapter now has a Blade component (`<x-ispa::name>`), except `chart`. The Alpine plugin gains the behaviour they need: `ispaInputNumber`, `ispaSlider`, `ispaSelect`, `ispaAutoComplete`, `ispaTabs`, `ispaCollapse`, `ispaDropdown`, `ispaMenu`, `ispaPopover` (tooltip and popover), `ispaPopconfirm`, `ispaDialog` (modal and drawer), `ispaTable`, `ispaTree`, `ispaDatePicker`, `ispaTimePicker`, `ispaCascader` and `ispaUpload`, the directive `x-ispa-confirm`, and the magics `$ispaConfirm` and `$ispaNotify`. Put `<x-ispa::strings />` once in the layout so the texts that JavaScript builds (confirm buttons, notification dismiss, tree load error, upload progress) follow the page language; the plugin also reads a `data-ispa-strings` attribute on `<html>`. The Blade package ships in the same release (`ispa-tech/element-blade`, split from `packages/blade`).
- c66eb62: First release of `@ispa-tech/element-alpine`: an Alpine.js 3 plugin with the directives `x-ispa-reveal` and `x-ispa-count`, the data components `ispaSegmented`, `ispaSwitch`, `ispaAlert` and `ispaToast`, the magic `$ispaToast`, and `dist/element-alpine.iife.js` for sites that load Alpine as a static script. The core package now exports `STATUS_ICONS` and `CLOSE_ICON`, so every adapter draws the same icons.
- 7868b20: Add `pricing-toggle`, the first expressive component (ported from Lucian UX/UI Prompt #056, MIT): the contract, `i-pricing-toggle` for Vue, and the `ispaPricingToggle` data component for Alpine and the Blade component.

### Patch Changes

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

## 2.0.0-next.5

### Patch Changes

- Updated dependencies [a69d48f]
- Updated dependencies [46db6b3]
- Updated dependencies [fb8cbfc]
- Updated dependencies [8509840]
  - @ispa-tech/element-core@2.0.0-next.6

## 2.0.0-next.4

### Patch Changes

- Updated dependencies [b0fced6]
- Updated dependencies [31c144b]
  - @ispa-tech/element-core@2.0.0-next.5

## 2.0.0-next.3

### Patch Changes

- Updated dependencies [d06d10a]
  - @ispa-tech/element-core@2.0.0-next.4

## 2.0.0-next.2

### Patch Changes

- Updated dependencies [9f26842]
  - @ispa-tech/element-core@2.0.0-next.3

## 2.0.0-next.1

### Minor Changes

- c66eb62: First release of `@ispa-tech/element-alpine`: an Alpine.js 3 plugin with the directives `x-ispa-reveal` and `x-ispa-count`, the data components `ispaSegmented`, `ispaSwitch`, `ispaAlert` and `ispaToast`, the magic `$ispaToast`, and `dist/element-alpine.iife.js` for sites that load Alpine as a static script. The core package now exports `STATUS_ICONS` and `CLOSE_ICON`, so every adapter draws the same icons.
- 7868b20: Add `pricing-toggle`, the first expressive component (ported from Lucian UX/UI Prompt #056, MIT): the contract, `i-pricing-toggle` for Vue, and the `ispaPricingToggle` data component for Alpine and the Blade component.

### Patch Changes

- Updated dependencies [c66eb62]
- Updated dependencies [651b04c]
- Updated dependencies [c749665]
- Updated dependencies [0521547]
  - @ispa-tech/element-core@2.0.0-next.2
