/*
 * What a consumer has to act on when it moves past a version. Short, taken from the CHANGELOG.md files of the packages; the changelog
 * holds the full text. Add an entry with the release that needs it.
 *
 * `packages` are the names after `element-`; `blade` is the Composer package and `flutter` the pub package.
 */
export interface Note {
  version: string
  packages: string[]
  text: string
}

export const NOTES: Note[] = [
  {
    version: '2026.12.23',
    packages: ['react'],
    text: 'Table: a row checkbox is named with its row ("Select row: Pear"). A test that looks for the exact name "Select row" needs the new name.',
  },
  {
    version: '2026.12.24',
    packages: ['vue'],
    text: 'A form with text that a date or time picker cannot accept is no longer sent. A press outside reads typed text. Add ispa.datepicker.choose, ispa.rangepicker.incomplete and ispa.timepicker.incomplete to your own translations.',
  },
  {
    version: '2026.12.24',
    packages: ['html', 'css'],
    text: 'Plain HTML: an icon-only round button needs the class ispa-button--icon-only. Remove a fixed width that corrected the oval.',
  },
  {
    version: '2026.12.24',
    packages: ['alpine', 'blade'],
    text: 'Blade pagination: a new page size goes to page 1. Use keep-on-resize="page" or "item" for another behaviour.',
  },
  {
    version: '2026.12.25',
    packages: ['vue', 'react', 'svelte', 'html', 'astro', 'alpine', 'blade'],
    text: 'Pickers with OK: a press on the empty page or on a button now takes the choice instead of dropping it. A Cancel button of the page has to write the old value back; Escape still drops the choice.',
  },
  {
    version: '2026.12.25',
    packages: ['react', 'svelte', 'html', 'astro', 'alpine', 'blade'],
    text: 'Text that a picker cannot take stays in the field and stops the submit. A page that saves without a form has to listen for the text error (onTextError, ontexterror, ispa:text-error or text-error).',
  },
  {
    version: '2026.12.25',
    packages: ['alpine', 'blade'],
    text: 'Publish the picker and upload views again if you copied them, and add the new texts to copied language files (datepicker.*, rangepicker.incomplete, timepicker.*, upload.wait, upload.cancel). A form is refused while an upload with an action still runs. Update the Composer package and element-alpine together.',
  },
  {
    version: '2026.12.25',
    packages: ['vue', 'react', 'svelte', 'react-native', 'flutter'],
    text: 'Tree and chip group keep a checked key whose node is not loaded, and send it back. If the server refuses unknown keys, drop them when everything is loaded.',
  },
  {
    version: '2026.12.25',
    packages: ['vue', 'alpine', 'blade'],
    text: 'Select with mode="tags": text typed and not entered becomes a tag when the field is left. Escape drops it.',
  },
  {
    version: '2026.12.25',
    packages: ['vue', 'blade'],
    text: 'An option with a description has no comma in its accessible name any more. A test that looks for the exact name needs the new name.',
  },
  {
    version: '2026.12.25',
    packages: ['react'],
    text: 'Table: a change of the sorting goes back to page 1. A page that controls the page number gets page 1 through onChange and pagination.onChange.',
  },
]
