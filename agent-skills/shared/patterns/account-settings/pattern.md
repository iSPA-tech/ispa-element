---
title: Account settings
summary: Profile, preferences, theme and password change, each saved on its own.
en: [account settings, profile page, user preferences, theme settings, dark mode setting, change password form, password change]
vi: [cài đặt tài khoản, trang hồ sơ, tùy chọn người dùng, đổi giao diện sáng tối, đổi mật khẩu, thông tin cá nhân]
vue: [alert, button, checkbox, form, form-item, input, radio-group, select, skeleton]
react: [alert, button, checkbox, form-item, input, radio-group, select, skeleton]
no_blade: No Blade version was written: use `server-errors` for each form and the theme switch of the Blade package.
group: Account
---

## Dependencies

- Props: `load()` returning `{ name, email, language, digest }`, `saveProfile`, `savePreferences`, `changePassword({ current_password, password, password_confirmation })`; the last three reject with `{ errors }` as Laravel does.
- The theme uses `readTheme` and `applyTheme`: it is kept in `localStorage` and set as `data-theme` on `<html>`. Call `applyTheme(readTheme())` before the page draws, or a stored dark theme flashes light.

## Behaviour

- Three forms. A save of one does not send, reset or hide what is typed in another.
- The theme changes at once and belongs to the device; language and e-mail belong to the account and need Save.
- The password fields are emptied after success. The server checks the current password; this page cannot.

## Accessibility

- Each part is a section with a heading; errors stand at their fields and the first one gets the focus.
- Password fields have the `autocomplete` values that password managers read, and none of them blocks pasting.

## Common mistakes

- One Save button for everything: a refused password then blocks the name.
- Sending the password with the profile form, or writing it to a log or the address.
- Putting the theme on the server only, so that every device gets the same.
- Changing the e-mail address without asking the person to confirm it.

## Known limits

- No avatar, two-factor or session list. Changing the e-mail address is saved as it is: confirmation is the server's work.
- To ask before the page is left with changes, see `unsaved-changes`.
