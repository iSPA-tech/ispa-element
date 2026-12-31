---
title: Application shell for an admin page
summary: Side menu or drawer, breadcrumb, actions.
en: [responsive admin layout, app shell, application shell, sidebar navigation, collapsible sidebar, breadcrumb and page heading, action toolbar, hamburger menu drawer, mobile navigation, skip link]
vi: [bố cục trang quản trị, khung ứng dụng, menu bên trái, thu gọn menu, menu trên điện thoại, khung trang quản trị, thanh điều hướng thu gọn]
vue: [breadcrumb, button, drawer]
react: [breadcrumb, button, drawer]
blade: [breadcrumb, button, drawer]
group: Navigation
---

## Dependencies

- Props: `items`, a list of `{ key, label, href, actions? }`, the first one the home page; `start`, the key of the first page; `appName`.
- Vue: the content is the default slot (`{ page }`), a button of the page raises `action`. React: `children(page)` and `onAction`.
- Blade: `items`, `current`, the content as the slot and the buttons as the `actions` slot. It needs the Alpine plugin and `Alpine.data('adminShell', adminShell)` with the script in the comment of the Blade file.
- The current page is kept here so that the file runs alone: take it from your router instead and put your page in place of the line of text.

## Behaviour

- From 1024 px the menu is at the side and can be folded away; the choice is remembered on the device. Below that a Menu button opens it in a drawer.
- Choosing a page closes the drawer and moves the focus to the page heading. A window made wide closes the drawer.
- The breadcrumb is the home page and this page, and the home page has none. The actions of the page stand beside the heading and wrap below it on a phone.

## Accessibility

- The first Tab is "Skip to content". One `main`, one `h1`, the menus are `nav` elements with a name, the current page has `aria-current`.
- The fold button says what it will do and has `aria-expanded`. Closing the drawer without a choice returns the focus to the Menu button.
- The actions are a named group, not an ARIA toolbar: each button stays in the Tab order.

## Common mistakes

- Hiding the side menu with CSS and leaving no other way to it on a phone.
- A skip link that changes the address of a hash router.
- Returning the focus to the Menu button after a page was chosen.
- Folding the menu into a rail of letters or unnamed icons: nobody can read it.

## Known limits

- One level of menu. A second level needs its own list and a longer breadcrumb.
- Blade: every choice is a full page request, so the focus starts at the top of the new page.
