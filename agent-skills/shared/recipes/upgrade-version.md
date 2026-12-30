# Upgrade the library

1. `lookup adapters` prints the installed numbers. All packages of the library carry one number: move them together, also `element-css`, `element-tokens`, `element-alpine` and `element-contracts`.
2. Read the release notes between the two numbers at https://github.com/iSPA-tech/ispa-element/releases. Note every line about a component that the project uses.
3. Before the upgrade, run the project's build and tests and keep the result, and `lookup check <files>` for the files that use the library.
4. Upgrade in a commit of its own, without other changes. From the release after 2026.12.25 `npx @ispa-tech/element-codemod upgrade --version <number> --dry-run`, then without `--dry-run`, sets the exact number in every `package.json` and prints the install command; `verify` checks the result, `undo` takes it back. npm writes the number without leading zeros: `2027.1.1`.
5. Run `lookup adapters` again: a version warning means that one package stayed behind.
6. Run `lookup check <files>` again. New ERROR lines are names that are gone; `[deprecated-api]` lines name what replaces them. Fix errors now; deprecated names can follow in another change.
7. Type check, build, tests, then open the screens that the notes touch, in both themes.
