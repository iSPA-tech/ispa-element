---
name: ispa-element
description: Use when building or changing UI with the iSPA Element library (@ispa-tech/element-* npm packages or ispa-tech/element-blade) in Vue, React, Svelte, Astro, plain HTML or Laravel Blade, including forms, dialogs, tables, lists, page layouts, and any IButton, i-button or x-ispa component. Looks up the API of the installed version before code is written.
---

# Building UI with iSPA Element

Component names and APIs differ between adapters and between versions, so take them from the project, not from memory. The lookup script reads the installed packages and prints short answers. It writes nothing; to read tags it may load the Vue or TypeScript compiler of the project. Ask the user before you run it if your tool asks for permission.

```bash
LOOKUP='{{SKILL_DIR}}/scripts/element-lookup.mjs'   # run from the project root, or add --root <folder>
node "$LOOKUP" adapters
```

In the rest of this skill, `lookup <command>` means `node "$LOOKUP" <command>`. Set the variable again if your shell does not keep it between calls.

## Workflow

1. **Detect.** `lookup adapters` prints the frameworks, the installed adapter and its number, and the registry that matches. Pass `--adapter` to later commands when more than one adapter is installed. If no adapter is installed, ask before you add one.
2. **Get the contracts of that number.** They hold the registry and are optional. If `adapters` says they are missing or have another number, either use the temporary install it prints (the project files do not change) and add `--contracts <folder>` to every command, or offer to add them as a development dependency at the adapter's exact version. Never add them to the runtime dependencies, and never take `latest`. A Blade project needs this too. Without them, `show` prints the declarations of the installed adapter instead; say in your report that the registry was not consulted.
3. **Choose.** When you already know the component, go straight to `show`. Otherwise `lookup find "<need>"` takes the need in plain words, English or Vietnamese, and gives the few components that fit, with the reason. Its order is a suggestion: when it says that nothing fits well, read `lookup list` (names by group) before you call the component missing. Pick the smallest set that does the job. Never read the registry folder or all contracts.
4. **Check the API before writing code.** `lookup show <component...>` for the components you will use, all in one command. It prints the adapter's own API. `--compact` prints names and defaults and says what it left out; `--only props|events|slots|methods|types` prints one group. Then:
   - allowed values and keys: `--contract`; events, async work or validation: `--notes`. Both come from the contract, which describes the Vue-style API: never take a prop or event name from them for another adapter;
   - a type that `show` names and does not print, a payload or a callback: `lookup type <Name>`, or `lookup show <component> --prop <name>` for a prop with every type it uses. Both say whether the type can be imported;
   - a component without a registry entry: `lookup types <component>`;
   - a working sample: `lookup show <component> --example`;
   - the same job in another adapter: `lookup map <component> <name> --from vue --to react`. It answers from the registry's mapping only; "unknown" stays unknown;
   - a function such as `confirm`, `message` or `useToast`: `lookup show <name>` prints its signature.
   Use only the names these commands print. A name under "NO <adapter> NAME" must not be written; the same job may have another name (React and Svelte use `open` for `modelValue`), so read `types` before you call it unsupported.
   For React, Svelte and Astro trust the registry entry and the package types, not the sentence in the Svelte and Astro READMEs that says their props are named as in React: that is not true for tables, form items and modals. A name you know from Ant Design, Element Plus or another library is a guess until a command prints it.
5. **Reuse before custom markup.** Search the project for its own wrappers, blocks and layouts first and follow their pattern. Then use a library component (`find`). Write custom markup only when both have nothing, and keep it to layout.
6. **Compose.** For a behaviour that screens repeat (login, record dialog, filters in the URL, server pages, delete, remote select, server errors, states), `lookup pattern "server pagination"` finds tested source; `lookup pattern login --adapter vue` prints one. Copy and adapt it, keeping its guards. The same search also has short guides without source, by situation: a double submit, forms with the same field names, a range still being chosen, a component in a table cell, a table on a phone, focus after a reload, number limits (`lookup pattern "gửi hai lần"`, then `lookup pattern send-once`). For a whole task, open the one file that fits in `recipes/`: new-application, add-page, add-form, add-crud-screen, migrate-component, upgrade-version, build-errors, visual-problems, review-application, convert-adapter. In them `vue:form.rules` means: adapter Vue, component `form`, name `rules`. Read the reference that fits, once:
   - [references/setup.md](references/setup.md): first component in a project, or a component that renders without styles;
   - [references/forms.md](references/forms.md): fields, validation, saving;
   - [references/dialogs.md](references/dialogs.md): modal, drawer, confirm;
   - [references/lists.md](references/lists.md): table, pagination, filters;
   - [references/layout-and-accessibility.md](references/layout-and-accessibility.md): page layout, small screens, keyboard, dark mode.
7. **Check small screens and accessibility** with the list in the last reference. Do it in a browser when you have one; if you have none, say that it was not checked.
8. **Verify and repair.** First `lookup check <changed files>`, then the project's own type check, build and tests. `check` reports ERROR (not in the installed version: fix it), WARN (likely wrong: confirm with `types`), SUGGESTION (works, but there is a better way), `project` lines (a stylesheet, script or package the project does not load) and UNKNOWN (spread, computed, unread or unconfirmed, which includes most Blade names and events: confirm it yourself). An id in brackets has an explanation: `lookup mistakes <id>`. Repair from their output, looking up the name again instead of trying variants. A green build proves little here, so know what each check misses:
   - no type check refuses a wrong value such as `variant="primry"`; `check` does for literal values;
   - Vue: `vue-tsc` without `strictTemplates` accepts unknown props and events. To try it, use a temporary tsconfig with `vueCompilerOptions.strictTemplates` (global `<i-...>` tags then fail wrongly); the table slots are missing from the Vue types, so take slot names from `show`;
   - React, Svelte, Astro: the type check reports unknown props; run it;
   - Blade: nothing else checks. An unknown prop is written into the HTML without a warning, so `check` is required; then render the page and read it;
   - plain HTML: nothing else checks. `check` covers `ispa-` classes and tags only (a mistyped `--modifier` class is a warning, so read warnings too); compare attributes and events with the example and try the page in a browser.
9. **Report honestly.** When the adapter does not have something (a component, prop, event or slot), do not invent it and do not pass it through as an unknown attribute. Say what is missing, what you used in its place, and what stays undone.

## Status words

`show` marks each group (props, events, slots, methods, two-way, import, examples) when the registry records a state:

- no mark, or **verified**: use it. **extracted**: use it, then build or type-check;
- **partial** or **unknown**: read the file that `show` names before you use that group;
- **UNSUPPORTED**: do not use it, and tell the user. **not applicable**: the adapter has no such concept;
- **not compared / unknown**: nothing is listed, which is not the same as "has none". Read the installed package;
- **NOT ESTABLISHED** events: test one before you use it. **Native handlers** are the framework's, not component events: they may not fire for what the component does.

Also: **MISSING** (the adapter does not have the component: do not write it), **UNVERIFIED** or **UNKNOWN (not read)** (read `lookup types <component>`, do not guess), and a version warning (the installed adapter is the evidence, not the contracts). Function APIs such as `message` or `useToast` may have no entry: `lookup show <name>` names the file to read.

## What the registry does not cover

- Callback and payload types that it could not read, and behavior beyond the notes. The package types and `lookup contract <component>` (Vue terms) come next.
- Blade and plain HTML have no types; Blade views and the package READMEs are the source there. Plain HTML entries are unverified.
- Older registries (such as 2026.12.21) cover only some components; for the others use `types` and `contract`.
- React Native and Flutter are not covered by this skill.
- Documentation for people: https://element.ispa.tech
