# @ispa-tech/element-codemod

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
