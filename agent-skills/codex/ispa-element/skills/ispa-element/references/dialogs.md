# Dialogs: modal, drawer, confirm

Check `lookup show modal` (or `drawer`) first. A dialog of the library is a native `<dialog>`; keep it, and do not add your own focus trap or backdrop. Focus returns to the control that opened it and the page behind is inert. [1]

## Who closes it

- **Vue:** the page owns `v-model`. While saving set `:confirm-loading="true"`; the person cannot close the dialog then. When the request fails, set it to `false`, show the error and leave the dialog open. [2]
- **React:** `open` is required and the dialog never closes itself: change it in `onClose`. `onOk` may return a promise; OK is busy until it settles. After success close it yourself. Give the request a time limit. [3]
- **Blade:** open with `$dispatch('ispa-dialog-open', { id: 'the-id' })`, close with `ispa-dialog-close`. OK closes at once unless a listener hands over the work: `x-on:ispa-ok="$event.detail.wait(save())"`. The dialog closes when the promise fulfils and stays open when it rejects. `fetch` does not reject on an error status, so throw yourself. [4]
- **Blade without JavaScript saving:** put an ordinary form in the body, give it an `id` and pass `ok-form="<id>"` so that OK submits it. `open` renders the dialog open, for example after a server validation error. [5]
- **Svelte:** `bind:open`; an `onok` that returns `false`, or a promise of `false`, keeps it open. [6]
- **HTML and Astro:** a button with `commandfor="<id>"` and `command="show-modal"` opens it. There is no waiting state: OK closes at once. [7][8]

## Accessibility of a dialog

- Give it a title. Escape and Cancel close it unless it is busy. Test with the keyboard: open, Tab through, Escape, and see that focus is back on the opening control. [1]
- Each dialog has its own `id` in Blade. When rows of a list share one dialog, fill it from the chosen row before opening.

## Confirm before a destructive action

Look up `popconfirm` or `confirm` with `lookup contract` and `lookup types`. Blade has `x-ispa-confirm` and `$ispaConfirm` (no tag). [9]

## Sources

1. packages/contracts/components/modal.md (`lookup contract modal --body`)
2. https://element.ispa.tech/getting-started/vue
3. https://element.ispa.tech/getting-started/react
4. https://element.ispa.tech/getting-started/blade
5. packages/blade/resources/views/components/modal.blade.php (`lookup types modal`)
6. packages/svelte/README.md
7. packages/astro/README.md
8. `lookup show modal --adapter html --notes` and packages/html/README.md
9. packages/blade/README.md
