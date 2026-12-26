# @ispa-tech/element-html

## 2026.12.16

First stable release under the shared CalVer number; no change since 2026.12.15.

## 2026.12.15

First stable release under the shared CalVer number; no change since 2026.12.14.

## 2026.12.14

First stable release under the shared CalVer number; no change since 2026.12.13.

## 2026.12.13

First stable release under the shared CalVer number; no change since 2026.12.12.

## 2026.12.12

### Minor Changes

- 11f3657: New package `@ispa-tech/element-html`: Element for a page without a framework and without a build step, as one stylesheet and one script. It has every component of the React package.
  
  - Modal, drawer, popover and collapse are native elements that the script completes.
  - Select, date and time pickers, slider, segmented control, form, tabs, table, tree, lightbox, popconfirm, editable text and read more are tags around native elements. The native control holds the value and sends the usual `input` and `change` events, and it works without the script.
  - Tooltip, copy button, QR code, count and countdown are tags that draw themselves. The other components need the classes only.
  
  `@ispa-tech/element-css` has the files of the button, text field, text area, select, checkbox, radio, form item, tabs, table, pagination and modal.
