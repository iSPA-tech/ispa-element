---
title: A select that depends on another select
summary: The second list follows the first and never shows stale options.
en: [cascading select, dependent select, country city, province district ward, linked dropdowns, chained select]
vi: [chọn phụ thuộc, chọn tỉnh thành quận huyện, danh sách phụ thuộc, chọn quốc gia rồi thành phố]
vue: [button, select]
react: [button, select]
no_blade: No Blade version was written: the Blade patterns cover full-page requests only.
group: Forms
---

## Dependencies

- Props: `countries()` and `cities(country, signal)`, each answering `{ value, label }[]`.
- React has no `cascader`. Vue has one for a tree that is already in the page; this pattern is for lists from a server.

## Behaviour

- The second select is off until the first has a value. Changing the first empties the second at once.
- Only the answer for the chosen first value is shown.
- A failed list offers Retry; the focus goes to the select that was retried.

## Accessibility

- Each select has a visible label. Waiting and failure are announced.

## Common mistakes

- Keeping the old child value when the parent changes: the form then holds a city of another country.
- Filling the child with whichever answer arrives last.
