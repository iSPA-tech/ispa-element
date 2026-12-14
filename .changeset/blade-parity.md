---
'@ispa-tech/element-alpine': minor
---

Every element component that has a contract and a Vue adapter now has a Blade component (`<x-ispa::name>`), except `chart`. The Alpine plugin gains the behaviour they need: `ispaInputNumber`, `ispaSlider`, `ispaSelect`, `ispaAutoComplete`, `ispaTabs`, `ispaCollapse`, `ispaDropdown`, `ispaMenu`, `ispaPopover` (tooltip and popover), `ispaPopconfirm`, `ispaDialog` (modal and drawer), `ispaTable`, `ispaTree`, `ispaDatePicker`, `ispaTimePicker`, `ispaCascader` and `ispaUpload`, the directive `x-ispa-confirm`, and the magics `$ispaConfirm` and `$ispaNotify`. Put `<x-ispa::strings />` once in the layout so the texts that JavaScript builds (confirm buttons, notification dismiss, tree load error, upload progress) follow the page language; the plugin also reads a `data-ispa-strings` attribute on `<html>`. The Blade package ships in the same release (`ispa-tech/element-blade`, split from `packages/blade`).
