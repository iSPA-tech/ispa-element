---
'@ispa-tech/element-core': patch
'@ispa-tech/element-vue': patch
'@ispa-tech/element-alpine': patch
'@ispa-tech/element-contracts': patch
---

Overlays and messages, after a review. The Blade views of the same components change with them.

- Modal, drawer and confirm stay open when the page says so, however often Escape is pressed, and always release the page scroll. A dialog the browser closed is asked about and shown again if it must stay.
- Escape closes one layer at a time: a popconfirm or a tooltip inside a modal (Vue), a lightbox or a command palette over a modal (Alpine) no longer takes the modal with it.
- Toasts and notifications raised while a dialog is open appear above it and can be used. Several raised together are all announced, and the pointer and the focus hold a message independently. In Vue the hosts `i-toast` and `i-notification` are now rendered in a `Teleport`.
- Escape closes a banner only when the focus is inside it, so closing a dialog no longer stores a dismissal.
- Menu items without a `key` work with the keyboard and report `item_<position>`.
- The command palette keeps the active result in view, and in Blade a press on the dark area closes it, as in Vue.
- A tooltip keeps the focus when the control it wraps becomes disabled or loading, and back.
- Addresses that run code are dropped from command palette, menu and lightbox links.
- Smaller fixes: focus after a popconfirm, popover and spin; modifier clicks on lightbox thumbnails; a one-word `x-ispa-confirm`; two confirms that wait at once; the page's own message in a bulk action bar (Alpine); `model-value` false on a Blade banner; app locales such as `vi_VN` in the save status.
