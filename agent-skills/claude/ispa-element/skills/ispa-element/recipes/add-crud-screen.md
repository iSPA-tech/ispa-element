# Add a CRUD screen

1. Read [lists.md](../references/lists.md) and [dialogs.md](../references/dialogs.md). Look for an existing list screen in the project and copy its pattern.
2. `lookup show table pagination modal form-item popconfirm --compact`. The columns are a type: `lookup type TableColumn` in Vue, `lookup type ITableColumn` in React, Svelte and Astro.
3. List: one place for the applied filters and the page; a changed filter goes back to page 1; an older answer never replaces a newer one.
4. Create and edit: one form in a dialog, following [add-form.md](add-form.md). The dialog stays open when the save fails:
   - Vue: `vue:modal.confirmLoading` while saving, then close it yourself;
   - React: `react:modal.onOk` may return a promise; change `react:modal.open` after success and in `react:modal.onClose`;
   - Svelte: `svelte:modal.onok` and `svelte:modal.confirmLoading`; set `svelte:modal.open` to false after success;
   - Blade: hand the promise over in `blade:modal.ispa-ok`.
5. Delete: ask first with `vue:popconfirm` or `react:popconfirm`, or with `vue:confirm` from code. In Svelte and Blade: `svelte:popconfirm`, `blade:popconfirm`. From code in Blade: `lookup show confirm` names what the Alpine plugin has.
6. After a delete of the last row of a page, go to the last page that exists.
7. Tell "nothing yet" from "nothing matches the filters", and show an error with a retry.
8. `lookup check <files>`, then type check, build, tests, and the whole path once in a browser.
