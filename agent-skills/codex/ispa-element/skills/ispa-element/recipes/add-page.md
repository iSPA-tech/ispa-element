# Add a page

1. Open the nearest existing page and copy its pattern: route, layout, data loading, texts, tests. The project's own wrappers come before the library.
2. List what the page must do, in plain words. For each need: `lookup find "<need>"`.
3. `lookup show <component...> --compact` for all chosen components in one command. Ask for one part later with `--only props` or `--prop <name>`.
4. Write the page with its four states: loading (`vue:skeleton`, `react:spin`), empty (`vue:empty`), error (`vue:alert`) and ready.
5. Navigation, menus and the page frame belong to the project's layout; the library has no sidebar.
6. Read [layout-and-accessibility.md](../references/layout-and-accessibility.md) and check at 375px and with the keyboard.
7. `lookup check <files>`, then the project's type check, build and tests.
