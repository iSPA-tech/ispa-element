---
title: No access, not found and server error
summary: One page for 403, 404 and 500 that says what to do next.
en: [permission denied, access denied page, forbidden, 403, 404 not found page, 500 server error page, error page, no permission]
vi: [không có quyền truy cập, trang 403, trang 404, trang lỗi máy chủ, không tìm thấy trang, từ chối truy cập]
vue: [button]
react: [button]
blade: [button]
group: User interaction
---

## Dependencies

- Props: `status` (403, 404 or 500), `home`, and optionally `retry()` and `reference`.
- Blade: publish one view for each code under `resources/views/errors/`.

## Behaviour

- The page replaces the content: put it where the route view would be, inside the application shell when the person is signed in.
- Retry is offered only when you pass `retry`; a second press while it runs does nothing, and a second failure is said.
- Never offer to repeat a request that changed data unless the server can recognise the repeat (see `retry-operation`).

## Accessibility

- One `h1`, which takes the focus when the page appears in a single-page application. The code is text, not only a picture.

## Common mistakes

- A blank page or a toast for a route the person may not open.
- A message that shows the stack trace, a table name or whether a hidden record exists: answer 404 where 403 would tell that it does.
- Hiding the button in the menu and nothing else: the server must refuse the request.
- A 500 view that reads the signed-in user or the database.

## Known limits

- Laravel's own debug page replaces the 500 view while `APP_DEBUG` is on.
