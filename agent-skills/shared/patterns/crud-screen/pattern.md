---
title: Management page with list, create, edit and delete
summary: Which patterns make a whole CRUD page, and in which order.
en: [crud, crud page, management page, admin page for records, reader management page, list create edit delete, manage users page]
vi: [trang quản lý, tạo trang quản lý, quản lý độc giả, quản lý người dùng, thêm sửa xóa, trang danh sách có thêm sửa xóa]
group: Data management
---

## Dependencies

- The recipe [add-crud-screen](../../recipes/add-crud-screen.md) has the steps; this names the source for each.

## Behaviour

1. List and pages: `lookup pattern server-pagination`; filters: `search-filters-url`; nothing found, failed: `list-states`.
2. Create and edit: `create-edit-dialog`; errors of a 422: `server-errors`; Laravel forms on one page: `same-field-names`.
3. Delete: `confirm-delete`. Sending once: `send-once`.
4. Phone: `responsive-table`, `responsive-admin-page`.

## Accessibility

- After a dialog or a delete the focus goes to a control that exists: `lookup pattern focus-after-reload`.

## Common mistakes

- Copying all of them for a page that needs two.
