---
title: Admin page whose menu becomes a drawer
summary: Skip link, side menu or drawer by width, page heading and focus.
en: [responsive admin layout, app shell, sidebar navigation, hamburger menu drawer, mobile navigation, skip link]
vi: [bố cục trang quản trị, menu bên trái, menu trên điện thoại, khung trang quản trị, thanh điều hướng thu gọn]
vue: [button, drawer]
react: [button, drawer]
no_blade: No Blade version was written: the Blade patterns cover full-page requests only.
group: Navigation
---

## Dependencies

- Props: `items`, a list of `{ key, label, href }`, and `start`, the key of the first page.
- The current page is kept here so that the file runs alone: take it from your router instead and put your page in place of the line of text.
- Vue has `IMenu`; React has none, so both use a native list of links.

## Behaviour

- From 1024 px the menu is at the side. Below that a Menu button opens it in a drawer.
- Choosing a page closes the drawer and moves the focus to the page heading. A window made wide closes the drawer.

## Accessibility

- The first Tab is "Skip to content". One `main`, one `h1`, the menu is a `nav` with a name, the current page has `aria-current`.
- Closing the drawer without a choice returns the focus to the Menu button.

## Common mistakes

- Hiding the side menu with CSS and leaving no other way to it on a phone.
- A skip link that changes the address of a hash router.
- Returning the focus to the Menu button after a page was chosen.
