---
title: Guard unsaved changes on a full page
summary: Asks before a changed page is left, with a router or not.
en: [unsaved changes on a page, leave page warning, beforeunload, navigation guard, dirty form, discard changes when leaving]
vi: [cảnh báo rời trang, chưa lưu khi rời trang, chặn chuyển trang, thay đổi chưa lưu trên trang]
vue: [alert, button, input, modal, textarea]
react: [alert, button, input, modal, textarea]
blade: [button, form, form-item, input, textarea]
group: Forms
---

## Dependencies

- Props: `initial`, `save(values)` and `leave()`, which goes to the other page in your way.
- Blade: `action`, `name`, `about`; it needs the Alpine plugin and asks with the browser's own dialog only.
- For a record in a dialog, use `create-edit-dialog`.

## Behaviour

- Blade: typing marks the form as changed, also when the text is typed back; a page that comes back with errors counts as changed.
- Reload, closing the tab and a plain link to another document: the browser asks, only while there are changes.
- Navigation inside the page calls `confirmLeave()`, which answers true at once for an unchanged form.
- What is typed while a save runs still counts as unsaved. A failed save keeps everything.

## Routers

`confirmLeave` is all a router needs. These lines were written from the type declarations of the routers and were not run here.

- vue-router, inside this component: `onBeforeRouteLeave(() => confirmLeave())`. Then `leave` is `router.push(...)` and the button must not ask a second time: call `leave()` directly.
- React Router (data or framework mode only), inside this component: `const blocker = useBlocker(dirty)`, and in an effect `if (blocker.state === 'blocked') void confirmLeave().then((yes) => (yes ? blocker.proceed() : blocker.reset()))`. Then call `leave()` directly too.
- Without a router, the back button of a single-page application is not covered.

## Accessibility

- The question is a modal dialog; Escape keeps editing and the focus returns to where it was.

## Common mistakes

- A `beforeunload` listener that stays on while nothing changed.
- Comparing with the values from before the last save.
- Using `window.confirm` inside a router guard: it cannot be styled and blocks tests.
