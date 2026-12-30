# Convert a screen to another adapter

1. Say `<from>` and `<to>`. Both need a registry; pass `--adapter <to>` when the project has only one of them.
2. List the components of the screen, then `lookup show <component...> --compact --adapter <to>`. A MISSING one has no counterpart: `lookup find "<name>" --adapter <to>` names what to use, if anything.
3. For each prop, event and slot in use: `lookup map <component> <name> --from <from> --to <to>`. "unknown" means that nobody compared it: read `lookup show <component> --adapter <to>`, do not copy the name.
4. What always changes between adapters:
   - two-way values: `v-model` in Vue, `react:select.value` with `react:select.onChange`, `bind:` in Svelte, a form post or `x-model` in Blade;
   - open and close of a dialog: `vue:modal.modelValue`, `react:modal.open`, `svelte:modal.open`, `blade:modal.open`;
   - slots become props with content in React;
   - rules: only Vue checks a form with `vue:form.rules`. For the others move the check into the page or the server.
5. Convert behavior, not lines: write down what the old screen does in each state and test the new one against that list.
6. `lookup check <files>`, type check, build, tests, and both screens side by side.
7. Report what the target adapter does not have and what you used in its place.
