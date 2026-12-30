# Move a component from another library, or from custom markup

1. Change one component at a time, everywhere it is used, and keep the application working between steps.
2. Find the counterpart: `lookup list --grep <old name>` knows many names of Ant Design Vue; else `lookup find "<what it does>"`. When nothing fits, keep the old one and say so.
3. Write down which props, events and slots of the old component are really in use. Then `lookup show <component>` and map each one. A name that looks the same can behave differently: read `lookup show <component> --notes`.
4. From Ant Design Vue, the package `@ispa-tech/element-codemod` can do the renaming: start with `inventory`, then `rewrite --dry-run`. It leaves what it cannot map in a report. Ask before you add it.
5. Things that often differ: the look is `vue:button.variant`, not `type`; values and dates (`lookup mistakes`); who closes a dialog.
6. `lookup check <files>` after each component, then type check, tests and a look at the screen beside the old one.
7. Remove the old library only when nothing imports it any more, and with the owner's consent.
