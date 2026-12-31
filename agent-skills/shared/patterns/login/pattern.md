---
title: Login form
summary: Email and password with one request per press and one message for a wrong pair.
en: [login, sign in, login form, sign in form, password form]
vi: [đăng nhập, form đăng nhập, mật khẩu]
vue: [alert, button, checkbox, form, form-item, input]
react: [alert, button, checkbox, form-item, input]
blade: [button, checkbox, form, form-item, input]
group: Account
---

## Dependencies

- Vue and React prop: `login({ email, password, remember })`, rejecting on refusal. Blade prop: `action`.
- Rate limits, CSRF and session are the server's job.

## Behaviour

- Same message for unknown email and wrong password; the password is emptied and focused.
- Blade: the server redirects back with `auth.failed` on `email`; the password is not refilled.

## Accessibility

- Labels, `autocomplete="username"` and `current-password` so password managers work.

## Common mistakes

- Saying which of the two was wrong.
- Blocking paste in the password field.
- A form without `method="post"`: if the script fails, the password lands in the address.
