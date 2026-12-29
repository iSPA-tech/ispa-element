---
name: ispa-element
description: Use when building or changing UI with the iSPA Element library (@ispa-tech/element-* npm packages or ispa-tech/element-blade) in Vue, React, Svelte, Astro, plain HTML or Laravel Blade, including forms, dialogs, tables, lists, page layouts, and any IButton, i-button or x-ispa component. Looks up the API of the installed version before code is written.
---

# Building UI with iSPA Element

Component names and APIs differ between adapters and between versions, so take them from the project, not from memory. The lookup script reads the installed packages and prints short answers. It only reads files.

```bash
LOOKUP='{{SKILL_DIR}}/scripts/element-lookup.mjs'   # run from the project root, or add --root <folder>
node "$LOOKUP" adapters
```

In the rest of this skill, `lookup <command>` means `node "$LOOKUP" <command>`. Set the variable again if your shell does not keep it between calls.

## Workflow

1. **Detect.** `lookup adapters` prints the frameworks, the installed adapter and its number, and the registry that matches. Pass `--adapter` to later commands when more than one adapter is installed. If no adapter is installed, ask before you add one.
2. **Get the registry of that number.** If `adapters` says that `@ispa-tech/element-contracts` is missing or has another number, run the command it prints. It installs into a temporary folder, so the project files do not change; then add `--contracts <folder>` to every command. A Blade project needs this too, because the Composer package has no registry. If the install is not possible, use `types` (it reads the installed adapter itself) and say that the registry was not consulted.
3. **Choose.** `lookup list` (add `--grep <word>`) is the index. Pick the smallest set of components that does the job. Never read the registry folder or all contracts.
4. **Check the API before writing code.** `lookup show <component>` for each component you will use, and only for those. Then:
   - events, async work or validation: add `--notes`;
   - payload or callback types, or a component without a registry entry: `lookup types <component>`;
   - still unclear: `lookup contract <component>` (it describes the Vue API, so other adapters may differ);
   - a working sample: `lookup show <component> --example`.
   Use only the names these commands print. A name under "NO <adapter> NAME" must not be written; the same job may have another name (React and Svelte use `open` for `modelValue`), so read `types` before you call it unsupported.
   For React, Svelte and Astro trust the registry entry and the package types, not the sentence in the Svelte and Astro READMEs that says their props are named as in React: that is not true for tables, form items and modals. A name you know from Ant Design, Element Plus or another library is a guess until a command prints it.
5. **Reuse before custom markup.** Search the project for its own wrappers, blocks and layouts first and follow their pattern. Then use a library component (`list --grep`). Write custom markup only when both have nothing, and keep it to layout.
6. **Compose.** Read the reference that fits the task, once:
   - [references/setup.md](references/setup.md): first component in a project, or a component that renders without styles;
   - [references/forms.md](references/forms.md): fields, validation, saving;
   - [references/dialogs.md](references/dialogs.md): modal, drawer, confirm;
   - [references/lists.md](references/lists.md): table, pagination, filters;
   - [references/layout-and-accessibility.md](references/layout-and-accessibility.md): page layout, small screens, keyboard, dark mode.
7. **Check small screens and accessibility** with the list in the last reference. Do it in a browser when you have one; if you have none, say that it was not checked.
8. **Verify and repair.** First `lookup check <changed files>`, then the project's own type check, build and tests. Repair from their output, looking up the name again instead of trying variants. A green build proves little here, so know what each check misses:
   - no type check refuses a wrong value such as `variant="primry"`; `check` does for literal values;
   - Vue: `vue-tsc` without `strictTemplates` accepts unknown props and events. To try it, use a temporary tsconfig with `vueCompilerOptions.strictTemplates` (global `<i-...>` tags then fail wrongly); the table slots are missing from the Vue types, so take slot names from `show`;
   - React, Svelte, Astro: the type check reports unknown props; run it;
   - Blade: nothing else checks. An unknown prop is written into the HTML without a warning, so `check` is required; then render the page and read it;
   - plain HTML: nothing else checks. `check` covers `ispa-` classes and tags only (a mistyped `--modifier` class is a warning, so read warnings too); compare attributes and events with the example and try the page in a browser.
9. **Report honestly.** When the adapter does not have something (a component, prop, event or slot), do not invent it and do not pass it through as an unknown attribute. Say what is missing, what you used in its place, and what stays undone.

## What the registry does not cover

- Only some components have a registry entry; `list` says how many. For the others, `types <component>` shows what the installed adapter declares (for Blade, the `@props` of the view), and `contract <component>` shows the behavior in Vue terms.
- It holds names, not callback or event payload types. Those are in the package types (`types`). Blade and plain HTML have no types; Blade views and the package READMEs are the source there.
- Plain HTML entries are marked unverified.
- React Native and Flutter are not covered by this skill.
- Documentation for people: https://element.ispa.tech
