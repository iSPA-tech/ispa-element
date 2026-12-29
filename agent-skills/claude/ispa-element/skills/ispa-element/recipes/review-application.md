# Review an existing application

1. `lookup adapters` for the versions, then `lookup mistakes` for the known mistakes of the adapter.
2. `lookup check <files>` over all files that use the library. Report ERROR lines as faults, WARN after you confirmed them, UNKNOWN only when you looked them up yourself.
3. Read the main screens for what no tool finds:
   - loading, empty and error states; what happens when a save fails; a second press while saving;
   - labels of fields, names of icon-only buttons, order of the keyboard, focus after a dialog closes;
   - custom markup where the library has a component: `lookup find "<need>"`;
   - a wrapper that hides or renames props without need.
4. Open the application at 375px and on a desktop, in both themes, if you have a browser.
5. Run the project's own type check and tests; do not weaken them.
6. Report by severity, each with file, line, what is wrong, how you know and the smallest fix. Separate what you ran from what you only read.
7. Change nothing unless the request asks for it.
