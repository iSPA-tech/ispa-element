# @ispa-tech/element-codemod

Two tools in one binary, `element-codemod`: moving a Vue 3 application from Ant Design Vue to iSPA Element (`inventory`, `rewrite`), and keeping the iSPA Element version of a project in step (`check`, `upgrade`, `verify`, `undo`).

## Upgrade a project

```bash
element-codemod check [dir] [--json]
element-codemod upgrade [dir] --version X [--dry-run] [--offline] [--allow-dirty] [--report file.json] [--json]
element-codemod verify [dir] [--json]
element-codemod undo [dir] [--json]
```

`dir` is one project, by default the current folder, with the workspaces it declares (`workspaces` in `package.json`, `packages` in `pnpm-workspace.yaml`). The tool changes `package.json` files only. It runs no install, follows no symbolic link inside the project and starts no program in the project except `git`, which it asks about changes. All iSPA Element packages share one number, written `YYYY.M.N` without leading zeros.

### From 2026.12.19 to 2026.12.25

```bash
element-codemod upgrade --version 2026.12.25 --dry-run   # what would change, and what to act on; nothing is written
element-codemod upgrade --version 2026.12.25             # writes package.json and prints the install command
npm install --ignore-scripts --no-workspaces             # the printed command, run by you: it writes the lock file
element-codemod verify
git diff                                                  # review, test, commit: the tool commits nothing
```

The dry run prints:

```
Would change:
  package.json  dependencies  @ispa-tech/element-vue  2026.12.19 -> 2026.12.25
  package.json  dependencies  @ispa-tech/element-tokens  ^2026.12.19 -> 2026.12.25
Dry run: nothing was written.
To act on when you move:
  2026.12.24 [vue] A form with text that a date or time picker cannot accept is no longer sent. ...
  2026.12.25 [vue, ...] Pickers with OK: a press on the empty page or on a button now takes the choice ...
Next:
  npm install --ignore-scripts --no-workspaces
```

The upgrade writes the `package.json` files and prints the install command of the project's package manager. It does not run it. Run it yourself, then `verify`; until then `check` reports the lock file as stale. `element-codemod undo` puts the `package.json` files back; the lock file is yours to restore, with git or with another install.

### To 2027.1.1

```bash
element-codemod upgrade --version 2027.1.1 --dry-run
element-codemod upgrade --version 2027.1.1
# then the printed install command
element-codemod verify
```

- Write `2027.1.1`. `2027.01.01` is refused.
- A caret range such as `^2026.12.25` never reaches 2027, because the year is the major version. The upgrade pins dependencies, so this ends for them.
- A peer range is not changed. A library with the peer `^2026.12.25` gets `peer-unsatisfied` and exit code 1. Test the library with the new version first, then widen the range by hand, for example to `>=2026.12.25 <=2027.1.1`.

### What is changed, and what is only reported

| Changed | Only reported |
|---|---|
| `dependencies`, `devDependencies` and `optionalDependencies` in `package.json`: pinned to the exact number | `peerDependencies`; `workspace:`, `file:`, `link:`, git, URL, alias and `catalog:` entries; `overrides` and `resolutions`; Composer `ispa-tech/element-blade`; pub `ispa_element` |
| | Lock files: they are read, never written |

### Safety

- Uncommitted changes of a `package.json`, a lock file or `pnpm-workspace.yaml`, a manifest that git does not track, or a folder without git stop the upgrade. `--allow-dirty` goes on.
- A file that is saved while the tool runs is not overwritten: the upgrade stops and puts back what it had written.
- The target is looked up with `npm view`, run in an empty folder with your own npm settings. A registry that only the project's `.npmrc` names is not seen; use `--offline` for it. When the registry cannot be asked at all, the upgrade goes on and says that nobody confirmed the version.
- A write that fails, or `Ctrl+C`, puts the files back.
- The last run is recorded in `.element-upgrade/` of the project, which git ignores by itself. `undo` uses it, also after the process was killed, and refuses when a file has changed since. One run works on a project at a time.
- To see whether a folder is a member of a workspace, the folders above it are read, up to the top of its repository.

### Exit codes and reports

`0` fine, `1` a mismatch was found (for `upgrade`: an entry stays behind and is named; the rest is done), `2` refused or failed. `--report` writes to a new file, or over a report of this tool, and nowhere else. `--json` prints, and `--report file` writes, an object with `schemaVersion` (1), `status`, `dependencies`, `locked`, `problems` (each with a `code`), `changes`, `written`, `notes`, `warnings` and `commands`. After a refusal the fields about the project are missing.

`verify` is `check` plus: every npm dependency that names a version, also through a catalog, is one exact number, there is a lock file that fits the manifests, and what stands in `node_modules` fits the lock file.

## From Ant Design Vue

Moves a Vue 3 application from Ant Design Vue to iSPA Element, one component at a time. The rules come from `mappings.json` in this package: one entry per component, keyed by its contract id, with a `replaces` block and sometimes `also_replaces` (more antd tags that become the same component). `--mappings <file>` reads another file of the same shape.

## Inventory

```bash
element-codemod inventory src 'modules/*/admin/**/*.vue' --tag a-tag,a-switch --out inventory.json
```

Per antd tag: how often it is used, in how many files, and which attributes, events and slots, each with its count. Run it before writing a mapping: map what is in use, list the rest as `unsupported`.

## Rewrite

```bash
element-codemod rewrite src --only a-tag,message --dry-run
element-codemod rewrite src --only a-tag,message --report left.json
```

- An antd element named by a mapping becomes the element component: tag, props, events and slots are renamed as the mapping says. `<ATag>` and self-closing tags are handled.
- Only the rewritten names change. Everything else in the file keeps its formatting.
- A use the mapping does not map (an unknown prop, an `unsupported` one, an object `v-bind`, a dynamic name) is not rewritten at all. The whole element is left as it is and listed in the report as `{ file, line, tag, reason }`, for a person to fix.
- `message`, `notification` and `Modal` (when it is used only for `Modal.confirm`) move from the `ant-design-vue` import to `@ispa-tech/element-vue`. Call sites do not change: the signatures are the same.

## Mappings

Notes for the components whose mapping needs more than the table in `mappings.json`.

### alert

`a-alert` pages keep their props. `type="error"` is the `danger` variant. `message` and `description` are the
ant-design texts: with a description (or content in the default slot), `message` is the heading; alone, it is
the message itself, in normal weight, as ant-design shows it. `closable` is `dismissible`.

### button

`a-button`: `type` becomes `variant`, with the same names; a type ant-design does not know becomes `default`, as
ant-design renders it. `htmlType` becomes `native-type`. Sizes: `small`
becomes `xs` (24px), `large` becomes `lg`, and a button without a size gets `size="base"` (32px, ant-design's
middle), because the default of `i-button` is `sm`.

- ant-design renders a type it does not know as its default button: so does the codemod ('*').

### form-item

- A native change of a control inside bubbles to the item's root, as on ant-design's form item.
- A form item has no size in ant-design (the attribute only lands on its root) and no v-model.

### form

- Native events of the `<form>` pass through to the root, as on ant-design's form.

### input-number

`a-input-number`. Sizes: `small` becomes `xs`, `middle` becomes `base`. `stringMode` has no twin.

### input

`a-input`, `a-input-password` (becomes `type="password"`) and `a-input-search` (becomes `type="search"`).
Sizes: `small` becomes `xs`, `middle` becomes `base`, `large` stays `lg`. `enterButton` and `loading` on the
search input have no twin.

### modal

- ant-design 4.2.6 never fires close on a-modal: the page's @close is dead code there, so it is reported, not moved.
- An okType ant-design does not know renders as its default button there, so it does here ('*').

### radio-group

`a-radio-group`, with `a-radio` and `a-radio-button` inside. Sizes: `small` becomes `xs`, `middle` becomes
`base`.

### select

`a-select` with `a-select-option` and `a-select-opt-group`. Sizes: `small` becomes `xs`, `middle` becomes
`base`. `dropdownRender`, `optionLabelProp` and `open` have no twin.

### skeleton

`a-skeleton` pages keep their props. `paragraph` is the ant-design object: `{ rows: 4 }` gives four lines plus
the title line, five in all, as ant-design draws it; `title` set to false leaves the title line out. `rows` is a
number of lines without a title line. `active` is accepted and changes nothing: the sweep always runs, except
under reduced motion. `lines` wins when none of the three is given.

### switch

`a-switch` pages keep their props: `checked` is `modelValue`, `checkedValue` and `unCheckedValue` are `valueOn`
and `valueOff`. Two things differ and are worth a look after a rewrite:

- `checkedChildren` and `unCheckedChildren` become `textOn` and `textOff`. Ant-design draws that text inside
  the track; here it is a label after the switch, so the control is wider.
- ant-design's `change` gives the new value first. It becomes `update:modelValue`, which does the same. The
  element's own `change` event gives the click event first, then the value.

### table

- `emptyText` as an attribute (2 uses) has no mapping; the emptyText slot is mapped above.

## License

MIT
