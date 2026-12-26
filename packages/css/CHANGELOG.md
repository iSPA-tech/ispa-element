# @ispa-tech/element-css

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

- 0087440: New package: the styles as plain compiled CSS with BEM class names, for pages without Tailwind. It has the token variables and the files of the action bar, alert, badge, card, countdown, date picker, descriptions, drawer, popover, skeleton, steps, timeline and tree, and of the avatar, avatar group, chip group, collapse, copy button, count, divider, empty, number field, progress, QR code, range picker, rating, rating summary, read more, result, segmented control, slider, spin, statistic, switch, tag, time picker, tooltip, usage meter, attention strip, badge count, breadcrumb, editable text, lightbox, popconfirm, stat strip, stat tile, time range picker, toggle button, button, text field, text area, select, checkbox, radio, form item, modal, tabs, table and pagination. `all.css` has everything in one file.
- 11f3657: New package `@ispa-tech/element-html`: Element for a page without a framework and without a build step, as one stylesheet and one script. It has every component of the React package.
  
  - Modal, drawer, popover and collapse are native elements that the script completes.
  - Select, date and time pickers, slider, segmented control, form, tabs, table, tree, lightbox, popconfirm, editable text and read more are tags around native elements. The native control holds the value and sends the usual `input` and `change` events, and it works without the script.
  - Tooltip, copy button, QR code, count and countdown are tags that draw themselves. The other components need the classes only.
  
  `@ispa-tech/element-css` has the files of the button, text field, text area, select, checkbox, radio, form item, tabs, table, pagination and modal.
