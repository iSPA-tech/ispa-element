---
title: Matrix of permissions by role
summary: A table of checkboxes with group select; saves only the changes.
en: [permissions matrix, roles and permissions, access control table, checkbox grid, role editor]
vi: [ma trận phân quyền, phân quyền theo vai trò, bảng quyền, chọn quyền theo nhóm, quản lý vai trò]
vue: [alert, button, checkbox]
react: [alert, button, checkbox]
no_blade: No Blade version was written: the Blade patterns cover full-page requests only.
group: Data management
---

## Dependencies

- Props: `load()` answering `{ roles, groups, granted }` and `save(changes)`, a list of `{ role, permission, granted }`.
- A native table: the matrix needs checkboxes in its headers and group rows.
- The page only shows and edits. The server decides who may change which role.

## Behaviour

- The box of a column or of a group is checked, unchecked or mixed; a press on a mixed box grants all.
- Only what differs from the last save is sent. Undo returns to it. What is ticked during a save stays a change.
- A failed save keeps the ticks. Reload and closing the tab ask while there are changes.

## Accessibility

- Every box is named with its permission and role. Tab moves box by box, Space ticks. The table scrolls on a narrow screen.

## Common mistakes

- Boxes without names: a screen reader hears "checkbox" many times.
- Sending the whole matrix: it overwrites what another person changed in the meantime.
- Storing the mixed state instead of working it out from the boxes.
